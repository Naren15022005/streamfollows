import {
  BadRequestException, Body, Controller, Delete, Get, HttpCode, HttpException, Inject, Injectable, Module,
  Param, Post, Put, UnauthorizedException,
} from '@nestjs/common';
import { ApiBearerAuth, ApiProperty, ApiTags } from '@nestjs/swagger';
import { AuthError, Session } from '@supabase/supabase-js';
import { IsEmail, IsIn, IsNotEmpty, IsOptional, IsString, Matches, MaxLength, MinLength } from 'class-validator';
import { AuthUser, CurrentUser, Public } from '../common/auth.js';
import { unwrap } from '../common/errors.js';
import { RateLimit } from '../common/rate-limit.js';
import { AppConfig, CONFIG } from '../config.js';
import { SupabaseService } from '../supabase.js';

const OAUTH_PROVIDERS = ['google', 'twitch', 'discord', 'facebook', 'spotify'] as const;
type OAuthProvider = (typeof OAUTH_PROVIDERS)[number];

class EmailDto {
  @ApiProperty() @IsEmail() @MaxLength(254)
  email: string;
}

class LoginDto extends EmailDto {
  @ApiProperty() @IsString() @IsNotEmpty() @MaxLength(72)
  password: string;
}

class NewPasswordDto {
  @ApiProperty() @IsString() @MinLength(8) @MaxLength(72)
  password: string;
}

class DeleteAccountDto {
  @ApiProperty() @IsString() @IsNotEmpty() @MaxLength(72)
  password: string;

  @ApiProperty({ description: 'Nombre de usuario, como confirmación' }) @IsString() @IsNotEmpty() @MaxLength(24)
  confirm: string;
}

class RegisterDto extends EmailDto {
  @ApiProperty() @IsString() @MinLength(8) @MaxLength(72)
  password: string;

  @ApiProperty() @Matches(/^[A-Za-z0-9_]{3,24}$/)
  username: string;

  @ApiProperty({ required: false }) @IsOptional() @IsString() @MaxLength(60)
  displayName?: string;
}

class RefreshDto {
  @ApiProperty() @IsString() @IsNotEmpty() @MaxLength(2048)
  refreshToken: string;
}

const toSession = (s: Session) => ({
  accessToken: s.access_token,
  refreshToken: s.refresh_token,
  expiresAt: s.expires_at,
  user: { id: s.user.id, email: s.user.email },
});

const authFailure = (error: AuthError) =>
  new HttpException(error.code ?? 'auth_error', error.status && error.status >= 400 ? error.status : 400);

@Injectable()
export class AuthService {
  constructor(private readonly supabase: SupabaseService, @Inject(CONFIG) private readonly config: AppConfig) {}

  async register(dto: RegisterDto) {
    const { data, error } = await this.supabase.authClient().auth.signUp({
      email: dto.email,
      password: dto.password,
      options: {
        emailRedirectTo: this.config.authRedirectUrl,
        data: { username: dto.username, display_name: dto.displayName ?? dto.username },
      },
    });
    if (error) throw authFailure(error);
    // Sin sesión significa que Supabase exige confirmar el correo
    return data.session ? toSession(data.session) : { confirmationRequired: true };
  }

  async login({ email, password }: LoginDto) {
    const { data, error } = await this.supabase.authClient().auth.signInWithPassword({ email, password });
    if (error) throw authFailure(error);
    return toSession(data.session);
  }

  async magicLink({ email }: EmailDto) {
    const { error } = await this.supabase.authClient().auth.signInWithOtp({
      email,
      options: { emailRedirectTo: this.config.authRedirectUrl },
    });
    if (error) throw authFailure(error);
  }

  async refresh({ refreshToken }: RefreshDto) {
    const { data, error } = await this.supabase.authClient().auth.refreshSession({ refresh_token: refreshToken });
    if (error || !data.session) throw new UnauthorizedException('invalid_refresh_token');
    return toSession(data.session);
  }

  async logout(user: AuthUser) {
    const { error } = await this.supabase.authClient().auth.admin.signOut(user.token, 'local');
    if (error) throw authFailure(error);
  }

  async forgotPassword({ email }: EmailDto) {
    const { error } = await this.supabase
      .authClient()
      .auth.resetPasswordForEmail(email, { redirectTo: this.config.authRedirectUrl });
    if (error) throw authFailure(error);
  }

  async changePassword(user: AuthUser, { password }: NewPasswordDto) {
    const res = await fetch(`${this.config.supabaseUrl}/auth/v1/user`, {
      method: 'PUT',
      headers: {
        apikey: this.config.supabaseKey,
        Authorization: `Bearer ${user.token}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ password }),
    });
    if (!res.ok) {
      const body = (await res.json().catch(() => ({}))) as { error_code?: string };
      throw new HttpException(body.error_code ?? 'auth_error', res.status);
    }
  }

  async oauthUrl(provider: string) {
    if (!OAUTH_PROVIDERS.includes(provider as OAuthProvider)) throw new BadRequestException('unknown_provider');
    const { data, error } = await this.supabase.authClient().auth.signInWithOAuth({
      // El proveedor debe estar habilitado en el panel de Supabase
      provider: provider as OAuthProvider,
      // Destino fijo por configuración: evita redirecciones abiertas
      options: { redirectTo: this.config.authRedirectUrl, skipBrowserRedirect: true },
    });
    if (error) throw authFailure(error);
    return { url: data.url };
  }

  async deleteAccount(user: AuthUser, { password, confirm }: DeleteAccountDto) {
    if (!user.email) throw new UnauthorizedException('invalid_credentials');
    await this.login({ email: user.email, password });
    await unwrap(this.supabase.client(user.token).rpc('delete_my_account', { p_confirm: confirm }));
  }

  async me(user: AuthUser) {
    const db = this.supabase.client(user.token);
    const profile = await unwrap(db.from('profiles').select('*').eq('id', user.id).single());
    const memberships = await unwrap(
      db.from('memberships').select('role, community:communities(id, slug, name)').eq('user_id', user.id),
    );
    return { id: user.id, email: user.email, profile, memberships };
  }
}

// Límite estricto para frenar fuerza bruta y abuso de correos
@ApiTags('auth')
@RateLimit(10)
@Controller('auth')
export class AuthController {
  constructor(private readonly auth: AuthService) {}

  @Public() @Post('register')
  register(@Body() dto: RegisterDto) {
    return this.auth.register(dto);
  }

  @Public() @Post('login') @HttpCode(200)
  login(@Body() dto: LoginDto) {
    return this.auth.login(dto);
  }

  @Public() @Post('magic-link') @HttpCode(204)
  magicLink(@Body() dto: EmailDto) {
    return this.auth.magicLink(dto);
  }

  @Public() @Post('refresh') @HttpCode(200)
  refresh(@Body() dto: RefreshDto) {
    return this.auth.refresh(dto);
  }

  @Public() @Post('password/forgot') @HttpCode(204)
  forgot(@Body() dto: EmailDto) {
    return this.auth.forgotPassword(dto);
  }

  @Public() @Get('oauth/:provider')
  oauth(@Param('provider') provider: string) {
    return this.auth.oauthUrl(provider);
  }

  @ApiBearerAuth() @Put('password') @HttpCode(204)
  password(@CurrentUser() user: AuthUser, @Body() dto: NewPasswordDto) {
    return this.auth.changePassword(user, dto);
  }

  @ApiBearerAuth() @Post('logout') @HttpCode(204)
  logout(@CurrentUser() user: AuthUser) {
    return this.auth.logout(user);
  }

  @ApiBearerAuth() @Delete('me') @HttpCode(204)
  remove(@CurrentUser() user: AuthUser, @Body() dto: DeleteAccountDto) {
    return this.auth.deleteAccount(user, dto);
  }

  @ApiBearerAuth() @Get('me')
  me(@CurrentUser() user: AuthUser) {
    return this.auth.me(user);
  }
}

@Module({ controllers: [AuthController], providers: [AuthService] })
export class AuthModule {}
