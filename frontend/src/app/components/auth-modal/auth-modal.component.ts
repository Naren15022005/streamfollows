import { Component, Input, Output, EventEmitter } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';

export interface AuthFormData {
  username: string;
  password: string;
}

@Component({
  selector: 'app-auth-modal',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './auth-modal.component.html',
  styleUrls: ['./auth-modal.component.css']
})
export class AuthModalComponent {
  @Input() show = false;
  @Input() mode: 'LOGIN' | 'REGISTER' = 'REGISTER';

  authData: AuthFormData = {
    username: '',
    password: ''
  };

  showPassword = false;
  errors: Partial<Record<'username' | 'password', string>> = {};

  @Output() close = new EventEmitter<void>();
  @Output() authenticate = new EventEmitter<{ mode: 'LOGIN' | 'REGISTER'; data: AuthFormData }>();

  setMode(mode: 'LOGIN' | 'REGISTER'): void {
    this.mode = mode;
    this.errors = {};
    this.showPassword = false;
  }

  closeModal(): void {
    this.errors = {};
    this.showPassword = false;
    this.close.emit();
  }

  clearError(field: 'username' | 'password'): void {
    delete this.errors[field];
  }

  togglePassword(): void {
    this.showPassword = !this.showPassword;
  }

  onSubmit(): void {
    if (!this.validate()) {
      return;
    }
    this.authenticate.emit({ mode: this.mode, data: this.authData });
  }

  private validate(): boolean {
    this.errors = {};
    const username = this.authData.username.trim();

    if (!username) {
      this.errors.username = 'El nombre de usuario es obligatorio.';
    } else if (username.length < 3) {
      this.errors.username = 'Debe tener al menos 3 caracteres.';
    } else if (/\s/.test(username)) {
      this.errors.username = 'No debe contener espacios.';
    }

    if (!this.authData.password) {
      this.errors.password = 'La contraseña es obligatoria.';
    } else if (this.mode === 'REGISTER' && this.authData.password.length < 6) {
      this.errors.password = 'Mínimo 6 caracteres.';
    }

    return Object.keys(this.errors).length === 0;
  }
}
