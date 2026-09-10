import { Controller, Post, Body } from '@nestjs/common';
import { AuthService } from './auth.service';
import { UserProfile } from '../../common/interfaces';
import { RegisterUserDto } from './dto/register-user.dto';

@Controller('auth')
export class AuthController {
  constructor(private readonly authService: AuthService) {}

  @Post('register')
  async register(@Body() dto: RegisterUserDto): Promise<{ user: UserProfile; token: string }> {
    return await this.authService.register(dto);
  }

  @Post('login')
  async login(@Body('identifier') identifier: string): Promise<{ user: UserProfile; token: string }> {
    return await this.authService.login(identifier || 'AlexStreamer');
  }
}
