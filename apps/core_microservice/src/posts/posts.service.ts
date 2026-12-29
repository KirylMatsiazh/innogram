import { BadRequestException, ForbiddenException, Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { DataSource, EntityManager, In, Repository } from 'typeorm';
import { Post as PostEntity } from '../database/entities/post.entity.js';
import { CreatePostDto } from './dto/create-post.dto.js';
import { UpdatePostDto } from './dto/update-post.dto.js';
import { Profile } from '../database/entities/profile.entity.js';
import { AssetsService } from '../assets/assets.service.js';
import { Asset } from '../database/entities/asset.entity.js';
import { PostAsset } from '../database/entities/post-asset.entity.js';
import { PostResponse } from './post-response.js';
import { ProfileFollow } from '../database/entities/profile-follow.entity.js';
import { isEmpty } from 'class-validator';

@Injectable()
export class PostsService {

    private async validateAssets(
        manager: EntityManager,
        assetIds: string[],
        userId: string,
        postId?: string
    ): Promise<void>
    {
        if(assetIds.length === 0){
            return;
        }

        const existingAssets = await manager.find(
            Asset,
            { where: {
                id: In(assetIds),
                createdBy: {id: userId}
            } }
        )

        if(existingAssets.length !== assetIds.length){
            throw new BadRequestException('Some assets are invalid or unavailable.');
        }

        const relatedPostAssets = await manager.find(
            PostAsset,
            {
                where: { asset: { id: In(assetIds) } },
                relations: { post: true } 
            }
        );

        relatedPostAssets.forEach((e) => {
            if(e.post.id !== postId){
                throw new BadRequestException('Some assets are invalid or unavailable.');
            }
        })

    }

    private async findPostEntity(id: string): Promise<PostEntity> {
        const post = await this.postRepository.findOne({
            where: { id },
            relations: { postAssets: { asset: true } },
        });
        if (!post) throw new NotFoundException(`Post with ID ${id} not found`);
        return post;
    }

    private toResponse(post: PostEntity): PostResponse {
        return {
            id: post.id,
            content: post.content,
            isArchived: post.isArchived,
            createdAt: post.createdAt,
            updatedAt: post.updatedAt,
            assets: [...post.postAssets]
                .sort((a, b) => a.orderIndex - b.orderIndex)
                .map((pa) => ({
                    id: pa.asset.id,
                    fileName: pa.asset.fileName,
                    fileType: pa.asset.fileType,
                    fileSize: pa.asset.fileSize,
                    orderIndex: pa.orderIndex,
                })),
        };
    }

    private async replaceAssets(manager: EntityManager, postId: string, userId: string, assetIds: string[]): Promise<string[]>{

        await this.validateAssets(manager, assetIds, userId, postId);
    
        const currentAsset = await manager.find(
            PostAsset,
            {
                where: { post: { id: postId } },
                relations: { asset: true }
            }
        )  
    
        const removedAssets = currentAsset.filter((pa) => !assetIds.includes(pa.asset.id));

        await manager.remove(currentAsset);
        await manager.remove(removedAssets.map(pa => pa.asset))

        const newPostAsset = assetIds.map((assetId, index) =>
            manager.create(PostAsset, {
                post: { id: postId },
                asset: { id: assetId },
                orderIndex: index,
                createdBy: { id: userId },
                updatedBy: { id: userId },
            }),
        );
        await manager.save(newPostAsset);

        return removedAssets.map(pa => pa.asset.filePath);
    }

    private async isOwner(postId: string, userId: string): Promise<boolean>{
        return await this.postRepository.existsBy({ id: postId, profile: { user: { id: userId } } });
    }

    private async assertOwner(postId: string, userId: string): Promise<void>{
        const isPost = await this.postRepository.existsBy({ id: postId });
        if(!isPost){
            throw new NotFoundException("Post not found.");
        }

        const isAllowed = await this.isOwner(postId, userId);
        if(!isAllowed){
            throw new ForbiddenException("Requested post is not accessable for the current user.");
        }
    }

    constructor(
        @InjectRepository(PostEntity)
        private readonly postRepository: Repository<PostEntity>,

        @InjectRepository(Profile)
        private readonly profileRepository: Repository<Profile>,

        @InjectRepository(ProfileFollow)
        private readonly profileFollowRepository: Repository<ProfileFollow>,

        private readonly dataSource: DataSource,
        private readonly assetsService: AssetsService
    ) {}

    async createPost(postData: CreatePostDto, userId: string): Promise<PostResponse> {
    const assetIds = postData.assetIds ?? [];
    const profile = await this.findProfile(userId);

    const postId = await this.dataSource.transaction(async (manager) => {
        await this.validateAssets(manager, assetIds, userId);

        const post = manager.create(PostEntity, {
            profile: { id: profile.id },
            content: postData.content,
            createdBy: { id: userId },
            updatedAt: new Date(),
        });
        await manager.save(post);

        const links = assetIds.map((assetId, index) =>
            manager.create(PostAsset, {
                post: { id: post.id },
                asset: { id: assetId },
                orderIndex: index,
                createdBy: { id: userId },
                updatedBy: { id: userId },
            }),
        );
        await manager.save(links);

        return post.id;
    });

    return this.findPostById(postId, userId);
}

    async findAllPosts(): Promise<PostResponse[]> {
        const posts = await this.postRepository.find({
            relations: { postAssets: { asset: true } },
            order: { createdAt: 'DESC' },
            where: { isArchived: false }
        });
        return posts.map((post) => this.toResponse(post));
    }

    async findPostById(id: string, userId: string): Promise<PostResponse> {
        const postEntity = await this.findPostEntity(id);
        if(postEntity.isArchived && !(await this.isOwner(id, userId))){
            throw new NotFoundException("Post not found.");
        }

        return this.toResponse(postEntity);
    }


    async updatePost(id: string, userId: string, postData: UpdatePostDto): Promise<PostResponse> {
        await this.assertOwner(id, userId);
        const { assetIds, ...fields } = postData;

        const removedFiles = await this.dataSource.transaction(async (manager) => {
            const post = await manager.findOneBy(PostEntity, { id });
            if (!post) throw new NotFoundException(`Post with ID ${id} not found`);

            Object.assign(post, fields, { updatedBy: { id: userId } });
            await manager.save(post);

            if (assetIds === undefined) return [];
            return this.replaceAssets(manager, id, userId, assetIds);
        });

        await this.assetsService.removeFiles(removedFiles);   // only after the commit
        return this.findPostById(id, userId);
    }

    async deletePost(id: string, userId: string): Promise<{ deleted: boolean }> {
        await this.assertOwner(id, userId);

        const post = await this.findPostEntity(id);
        const assets = post.postAssets.map(pa => pa.asset);

        await this.dataSource.transaction(async (manager) => {
            await manager.remove(post);
            await manager.remove(assets);
        });

        await this.assetsService.removeFiles(assets.map(a => a.filePath));

        return { deleted: true };
    }

    async findProfile(userId: string): Promise<Profile> {
        const profile = await this.profileRepository.findOne({
            where: { 
                user: { id: userId }
            },
        });

        if(!profile){
            throw new NotFoundException(`Profile not found`);
        }
        return profile;
    }

    async setArchived(id: string, userId: string, archived: boolean): Promise<PostResponse>{
        await this.assertOwner(id, userId);
        const post = await this.findPostEntity(id);

        post.isArchived = archived;
        await this.postRepository.save(post);

        return this.toResponse(await this.findPostEntity(id));
    }

    async findArchivedPosts(userId: string): Promise<PostResponse[]>{

        const posts = await this.postRepository.find({
            relations: { postAssets: { asset: true } },
            order: { createdAt: 'DESC' },
            where: { isArchived: true,  profile: { user: { id: userId } }}
        });
        return posts.map((post) => this.toResponse(post));
    }

    async findFeed(userId: string): Promise<PostResponse[]>{
        const profile = await this.findProfile(userId);

        const follows = await this.profileFollowRepository.find({
            where: { followerProfile: { id: profile.id }, accepted: true },
            relations: { followedProfile: true },
        });


        const followedProfileIds = follows.map(
            f => f.followedProfile.id
        );
        if(followedProfileIds.length === 0){
            return [];
        }

        const followersPosts = await this.postRepository.find({
            where: { isArchived: false, profile: { id: In(followedProfileIds), deleted: false } },
            relations: { postAssets: { asset: true } },
            order: { updatedAt: 'DESC' },
        })

        return followersPosts.map((post) => this.toResponse(post));
    }
}