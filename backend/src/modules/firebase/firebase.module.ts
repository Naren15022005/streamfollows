import { Module, Global } from '@nestjs/common';
import { FirebaseService } from './firebase.service';
import { FirebaseMigrationService } from './firebase.migration.service';
import { DatabaseStore } from '../../store/database.store';

@Global()
@Module({
  providers: [FirebaseService, FirebaseMigrationService, DatabaseStore],
  exports: [FirebaseService, DatabaseStore],
})
export class FirebaseModule {}
