import { Controller, Get, Post, Patch, Delete, Body, Param, ParseUUIDPipe } from '@nestjs/common';
import { PostsService } from './posts.service.js';
import { CreatePostDto } from './dto/create-post.dto.js';
import { UpdatePostDto } from './dto/update-post.dto.js';
import type { AuthUser } from '../auth/AuthUser.js';
import { CurrentUser } from '../auth/current-user.decorator.js';
import {
    ApiTags,
    ApiOperation,
    ApiResponse,
    ApiParam,
} from '@nestjs/swagger';
import { PostResponse } from './post-response.js';

@ApiTags('Posts')
@Controller('posts')
export class PostsController {
    constructor(private readonly postsService: PostsService) {}

    @Post()
    @ApiOperation({ summary: 'Create a post' })
    @ApiResponse({ status: 201, description: 'Post created' })
    @ApiResponse({ status: 400, description: 'Invalid request' })
    createPost(
        @Body() postData: CreatePostDto,
        @CurrentUser() user: AuthUser
    ): Promise<PostResponse> {
        return this.postsService.createPost(postData, user.userId);
    }

    @Get()
    @ApiOperation({ summary: 'Get all posts' })
    @ApiResponse({ status: 200, description: 'Posts returned' })
    findAllPosts(): Promise<PostResponse[]> {
        return this.postsService.findAllPosts();
    }

    @Get('archived')
    @ApiOperation({ summary: 'Get all archived posts' })
    @ApiResponse({ status: 200, description: 'Archived posts are found' })
    getArchivedPosts(@CurrentUser() user: AuthUser): Promise<PostResponse[]>{
        return this.postsService.findArchivedPosts(user.userId);
    }

    @Get('feed')
    getFeed(@CurrentUser() user: AuthUser): Promise<PostResponse[]>{
        return this.postsService.findFeed(user.userId);
    }

    @Get(':id')
    @ApiOperation({ summary: 'Get post by ID' })
    @ApiParam({ name: 'id', description: 'Post UUID' })
    @ApiResponse({ status: 200, description: 'Post found' })
    @ApiResponse({ status: 404, description: 'Post not found' })
    findPostById(@Param('id', ParseUUIDPipe) id: string, @CurrentUser() user: AuthUser): Promise<PostResponse> {
        return this.postsService.findPostById(id, user.userId);
    }

    @Patch(':id')
    @ApiOperation({ summary: 'Update post' })
    @ApiParam({ name: 'id', description: 'Post UUID' })
    @ApiResponse({ status: 200, description: 'Post updated' })
    @ApiResponse({ status: 404, description: 'Post not found' })
    updatePost(
        @Param('id', ParseUUIDPipe) id: string,
        @CurrentUser() user: AuthUser,
        @Body() postData: UpdatePostDto,
    ): Promise<PostResponse> {
        return this.postsService.updatePost(id, user.userId, postData);
    }

    @Delete(':id')
    @ApiOperation({ summary: 'Delete post' })
    @ApiParam({ name: 'id', description: 'Post UUID' })
    @ApiResponse({ status: 200, description: 'Post deleted' })
    @ApiResponse({ status: 404, description: 'Post not found' })
    deletePost(
        @Param('id', ParseUUIDPipe) id: string,
        @CurrentUser() user: AuthUser,
    ): Promise<{ deleted: boolean }> {
        return this.postsService.deletePost(id, user.userId);
    }

    @Patch(':id/archive')
    @ApiOperation({ summary: 'Archive a post' })
    @ApiResponse({ status: 200, description: 'Post archived successfully' })
    archivePost(@Param('id', ParseUUIDPipe) id: string, @CurrentUser() user: AuthUser): Promise<PostResponse>{
        return this.postsService.setArchived(id, user.userId, true);
    }
    
    @Patch(':id/unarchive')
    @ApiOperation({ summary: 'Unarchive a post' })
    @ApiResponse({ status: 200, description: 'Post unarchived successfully' })
    unarchivePost(@Param('id', ParseUUIDPipe) id: string, @CurrentUser() user: AuthUser): Promise<PostResponse>{
        return this.postsService.setArchived(id, user.userId, false);
    }

}