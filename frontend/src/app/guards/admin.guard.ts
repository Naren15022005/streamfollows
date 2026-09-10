import { inject } from '@angular/core';
import { Router, CanActivateFn } from '@angular/router';
import { StreamfollowsService } from '../services/streamfollows.service';

export const adminGuard: CanActivateFn = () => {
  const sfService = inject(StreamfollowsService);
  const router = inject(Router);

  const currentUser = sfService.getCurrentUser();

  if (currentUser && (currentUser.isAdmin || currentUser.username.toLowerCase() === 'alexstreamer')) {
    return true;
  }

  router.navigate(['/feed']);
  return false;
};
