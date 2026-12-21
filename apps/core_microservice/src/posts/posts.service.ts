import { ForbiddenException, Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Post as PostEntity } from '../database/entities/post.entity.js';
import { CreatePostDto } from './dto/create-post.dto.js';
import { UpdatePostDto } from './dto/update-post.dto.js';
import { Profile } from '../database/entities/profile.entity.js';
import { User } from '../database/entities/user.entity.js';

@Injectable()
export class PostsService {
    constructor(
        @InjectRepository(PostEntity)
        private readonly postRepository: Repository<PostEntity>,

        @InjectRepository(User)
        private readonly userRepository: Repository<User>,

        @InjectRepository(Profile)
        private readonly profileRepository: Repository<Profile>,
    ) {}

    async createPost(postData: CreatePostDto, userId: string): Promise<PostEntity> {

        const profile = await this.findProfile(userId);

        const post = this.postRepository.create({
            content: postData.content,
            profile: { id: profile.id },
            createdBy: { id: userId },
            updatedAt: new Date(),
        });

        return this.postRepository.save(post);
    }

    async findAllPosts(): Promise<PostEntity[]> {
        return this.postRepository.find({
            order: { createdAt: 'DESC' },
        });
    }

    async findPostById(id: string): Promise<PostEntity> {
        const post = await this.postRepository.findOneBy({ id });
        if (!post) {
            throw new NotFoundException(`Post with ID ${id} not found`);
        }
        return post;
    }

    async updatePost(id: string, userId: string, postData: UpdatePostDto): Promise<PostEntity> {
        const post = await this.findPostById(id);
        const user = await this.userRepository.findOne({
            where: {
                id: userId
            }
        });

        if(!(await this.postRepository.existsBy({ id, profile: { user: { id: userId } } }))){
            throw new ForbiddenException("This post does not belong to the current user.");
        }

        Object.assign(post, postData);
        Object.assign(post, {updatedBy: user});
        return this.postRepository.save(post);
    }

    async deletePost(id: string, userId: string): Promise<{ deleted: boolean }> {
        const post = await this.findPostById(id);
        if(!(await this.postRepository.existsBy({ id, profile: { user: { id: userId } } }))){
            throw new ForbiddenException("This post does not belong to the current user.");
        }

        await this.postRepository.remove(post);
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
}