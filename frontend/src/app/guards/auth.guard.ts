import { inject } from '@angular/core';
import { Router, CanActivateFn } from '@angular/router';
import { StreamfollowsService } from '../services/streamfollows.service';

export const authGuard: CanActivateFn = (route, state) => {
  const service = inject(StreamfollowsService);
  const router = inject(Router);

  const currentUser = service.getCurrentUser();
  if (currentUser && currentUser.id) {
    return true;
  }

  router.navigate(['/feed']);
  return false;
};
