export interface PostResponse {
    id: string,
    content: string,
    isArchived: boolean,
    createdAt: Date,
    updatedAt: Date,
    assets: {
        id: string,
        fileName: string,
        fileType: string,
        fileSize: number,
        orderIndex: number
    }[]
}