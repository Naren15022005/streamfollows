import { Injectable, NotFoundException, BadRequestException, Logger } from '@nestjs/common';
import { DatabaseStore } from '../../store/database.store';
import { FirebaseService } from '../firebase/firebase.service';
import { Post, Comment, SupportClaim } from '../../common/interfaces';
import { PlatformEnum, PostTypeEnum, CampaignTypeEnum, RoleNeededEnum, ActionTypeEnum, ClaimStatusEnum } from '../../common/enums';
import { FirestoreRepository } from '../../common/repositories/firestore.repository';

@Injectable()
export class PostsService {
  private readonly logger = new Logger(PostsService.name);
  private readonly postsRepo: FirestoreRepository<Post>;
  private readonly commentsRepo: FirestoreRepository<Comment>;
  private readonly claimsRepo: FirestoreRepository<SupportClaim>;

  constructor(
    private readonly db: DatabaseStore,
    private readonly firebaseService: FirebaseService,
  ) {
    this.postsRepo = new FirestoreRepository<Post>('posts', this.firebaseService, () => this.db.posts, this.db);
    this.commentsRepo = new FirestoreRepository<Comment>('comments', this.firebaseService, () => this.db.comments, this.db);
    this.claimsRepo = new FirestoreRepository<SupportClaim>('claims', this.firebaseService, () => this.db.claims, this.db);
  }

  async findAll(platform?: PlatformEnum, postType?: PostTypeEnum): Promise<Post[]> {
    const posts = await this.postsRepo.findAll((ref) => {
      let q: any = ref;
      if (platform && platform !== PlatformEnum.ALL) {
        q = q.where('platform', '==', platform);
      }
      if (postType) {
        q = q.where('postType', '==', postType);
      }
      return q;
    });

    let list = [...posts];
    if (platform && platform !== PlatformEnum.ALL) {
      list = list.filter((p) => p.platform === platform);
    }
    if (postType) {
      list = list.filter((p) => p.postType === postType);
    }
    return list.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
  }

  async findById(id: string): Promise<Post> {
    const post = await this.postsRepo.findById(id);
    if (!post) {
      throw new NotFoundException(`Publicación con ID ${id} no encontrada`);
    }
    return post;
  }

  async create(data: {
    authorId: string;
    title: string;
    content: string;
    imageUrl?: string;
    videoUrl?: string;
    documentName?: string;
    documentUrl?: string;
    isLive?: boolean;
    liveUrl?: string;
    poll?: { question: string; options: { label: string; votes: number; voters: string[] }[] };
    media?: { type: 'EMOJI' | 'STICKER' | 'GIF'; url?: string; emoji?: string }[];
    platform: PlatformEnum;
    postType: PostTypeEnum;
    campaignType?: CampaignTypeEnum;
    category?: string;
    roleNeeded?: RoleNeededEnum;
    requestedActions?: ActionTypeEnum[];
    targetLink?: string;
  }): Promise<Post> {
    const author = this.db.users.find((u) => u.id === data.authorId);
    if (!author) {
      throw new NotFoundException('Autor no encontrado');
    }

    const newPost: Post = {
      id: `post-${Date.now()}`,
      authorId: author.id,
      authorUsername: author.username,
      authorAvatarUrl: author.avatarUrl,
      title: data.title,
      content: data.content,
      imageUrl: data.imageUrl,
      videoUrl: data.videoUrl,
      documentName: data.documentName,
      documentUrl: data.documentUrl,
      isLive: data.isLive ?? false,
      liveUrl: data.liveUrl,
      poll: data.poll,
      media: data.media,
      platform: data.platform || PlatformEnum.GENERAL,
      postType: data.postType || PostTypeEnum.SOCIAL,
      campaignType: data.campaignType,
      requestedActions: data.requestedActions,
      roleNeeded: data.roleNeeded,
      category: data.category,
      targetLink: data.targetLink,
      claimsCount: 0,
      likesCount: 0,
      likedBy: [],
      commentsCount: 0,
      createdAt: new Date(),
    };

    await this.postsRepo.create(newPost);
    return newPost;
  }

  async toggleLike(postId: string, userId: string): Promise<Post> {
    const post = await this.findById(postId);
    const index = post.likedBy.indexOf(userId);

    if (index >= 0) {
      post.likedBy.splice(index, 1);
      post.likesCount = Math.max(0, post.likesCount - 1);
    } else {
      post.likedBy.push(userId);
      post.likesCount += 1;
    }

    await this.postsRepo.update(postId, {
      likedBy: post.likedBy,
      likesCount: post.likesCount,
    });
    return post;
  }

  async votePoll(postId: string, voterId: string, optionIndex: number): Promise<Post> {
    const post = await this.findById(postId);
    if (!post.poll || !post.poll.options[optionIndex]) {
      throw new BadRequestException('La encuesta o la opción no existe');
    }

    const allVoters = post.poll.options.flatMap((o) => o.voters);
    if (allVoters.includes(voterId)) {
      return post;
    }

    post.poll.options[optionIndex].votes += 1;
    post.poll.options[optionIndex].voters.push(voterId);

    await this.postsRepo.update(postId, { poll: post.poll });
    return post;
  }

  async getComments(postId: string): Promise<Comment[]> {
    const comments = await this.commentsRepo.findAll((ref) => ref.where('postId', '==', postId));
    return comments.filter((c) => c.postId === postId);
  }

  async addComment(postId: string, authorId: string, content: string, gifUrl?: string, mediaType?: 'GIF' | 'STICKER', emoji?: string): Promise<Comment> {
    const post = await this.findById(postId);
    const author = this.db.users.find((u) => u.id === authorId);
    if (!author) {
      throw new NotFoundException('Usuario no encontrado');
    }

    const newComment: Comment = {
      id: `cmt-${Date.now()}`,
      postId,
      authorId: author.id,
      authorUsername: author.username,
      authorAvatarUrl: author.avatarUrl,
      content,
      gifUrl,
      mediaType,
      emoji,
      createdAt: new Date(),
    };

    await this.commentsRepo.create(newComment);
    await this.postsRepo.update(postId, { commentsCount: post.commentsCount + 1 });
    post.commentsCount += 1;
    return newComment;
  }

  async claimSupport(postId: string, claimerId: string, proofUrl?: string): Promise<SupportClaim> {
    const post = await this.findById(postId);
    const claimer = this.db.users.find((u) => u.id === claimerId);
    if (!claimer) {
      throw new NotFoundException('Usuario colaborador no encontrado');
    }

    if (post.authorId === claimerId) {
      throw new BadRequestException('No puedes reclamar tu propia misión');
    }

    const existingClaim = this.db.claims.find(
      (c) => c.postId === postId && c.claimerId === claimerId
    );
    if (existingClaim) {
      throw new BadRequestException('Ya has reclamado o enviado prueba para este post');
    }

    // Los claims nacen en estado PENDING para exigir verificación explícita del creador
    const newClaim: SupportClaim = {
      id: `clm-${Date.now()}`,
      postId: post.id,
      claimerId: claimer.id,
      claimerUsername: claimer.username,
      claimerAvatarUrl: claimer.avatarUrl,
      proofUrl: proofUrl || claimer.socialLinks[0]?.url,
      status: ClaimStatusEnum.PENDING,
      createdAt: new Date(),
    };

    await this.claimsRepo.create(newClaim);
    await this.postsRepo.update(postId, { claimsCount: post.claimsCount + 1 });

    return newClaim;
  }

  async verifyClaim(claimId: string, approve: boolean): Promise<SupportClaim> {
    const claim = await this.claimsRepo.findById(claimId);
    if (!claim) {
      throw new NotFoundException('Reclamación no encontrada');
    }

    if (claim.status !== ClaimStatusEnum.PENDING) {
      return claim;
    }

    const firestore = this.firebaseService.getFirestore();
    const newStatus = approve ? ClaimStatusEnum.VERIFIED : ClaimStatusEnum.REJECTED;

    if (firestore) {
      try {
        await firestore.runTransaction(async (transaction) => {
          const claimRef = firestore.collection('claims').doc(claimId);
          const claimDoc = await transaction.get(claimRef);
          if (!claimDoc.exists) return;

          const currentClaim = claimDoc.data() as SupportClaim;
          if (currentClaim.status !== ClaimStatusEnum.PENDING) return;

          transaction.update(claimRef, { status: newStatus });
        });
      } catch (err) {
        this.logger.error(`Error en transacción de verificación en Firestore: ${err.message}`);
      }
    }

    claim.status = newStatus;
    await this.claimsRepo.update(claimId, { status: claim.status });
    return claim;
  }

  getClaimsForPost(postId: string): SupportClaim[] {
    return this.db.claims.filter((c) => c.postId === postId);
  }

  async getPendingClaimsForAuthor(authorId: string): Promise<SupportClaim[]> {
    const authorPosts = await this.findAll();
    const myPostIds = authorPosts.filter((p) => p.authorId === authorId).map((p) => p.id);
    const allClaims = await this.claimsRepo.findAll((ref) => ref.where('status', '==', ClaimStatusEnum.PENDING));
    return allClaims.filter((c) => myPostIds.includes(c.postId) && c.status === ClaimStatusEnum.PENDING);
  }

  async deletePost(postId: string): Promise<void> {
    await this.postsRepo.delete(postId);
    const comments = await this.getComments(postId);
    for (const c of comments) {
      await this.commentsRepo.delete(c.id);
    }
  }
}
