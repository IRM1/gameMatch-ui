import { Injectable } from '@angular/core';
import { HttpClient, HttpHeaders, HttpParams } from '@angular/common/http';
import { Observable } from 'rxjs';

export interface AppUser {
  userId: number;
  firstName: string;
  lastName: string;
  dob: string;
  email: string;
  gamertag: string;
  consoleId?: number;
  aboutUser?: string | null;
  gameIds?: number[];
}

export interface AppGame {
  gameId: number;
  gameTitle: string;
  singlePlayer: boolean;
  multiPlayer: boolean;
  primaryGenreId: number;
  userIds: number[];
}

export interface AuthResponse {
  sessionToken: string;
  user: AppUser;
}

export interface LoginRequest {
  email: string;
  password: string;
}

export interface SignupRequest {
  firstName: string;
  lastName: string;
  dob: string;
  email: string;
  gamertag: string;
  consoleId: number;
  aboutUser?: string;
  gameIds?: number[];
  password: string;
}

export interface ProfileUpdateRequest {
  firstName?: string;
  lastName?: string;
  dob?: string;
  gamertag?: string;
  consoleId?: number;
  aboutUser?: string;
  gameIds?: number[];
}

export interface MatchRecord {
  userId1: number;
  userId2: number;
  isMatched: boolean;
  user1: AppUser;
  user2: AppUser;
}

export interface DirectMessage {
  messageId: number;
  senderUserId: number;
  recipientUserId: number;
  messageBody: string;
  sentAt: string;
  readAt?: string | null;
  sentByCurrentUser: boolean;
}

export interface SendMessageRequest {
  messageBody: string;
}

@Injectable({
  providedIn: 'root'
})
export class MvpApiService {
  private readonly baseUrl = '/GamerMatch';
  private readonly sessionStorageKey = 'gamerMatch.sessionToken';

  constructor(private readonly http: HttpClient) {}

  getStoredSessionToken(): string | null {
    return window.localStorage.getItem(this.sessionStorageKey);
  }

  storeSessionToken(token: string): void {
    window.localStorage.setItem(this.sessionStorageKey, token);
  }

  clearSessionToken(): void {
    window.localStorage.removeItem(this.sessionStorageKey);
  }

  signUp(request: SignupRequest): Observable<AuthResponse> {
    return this.http.post<AuthResponse>(`${this.baseUrl}/auth/signup`, request);
  }

  login(request: LoginRequest): Observable<AuthResponse> {
    return this.http.post<AuthResponse>(`${this.baseUrl}/auth/login`, request);
  }

  logout(): Observable<void> {
    return this.http.post<void>(`${this.baseUrl}/auth/logout`, {}, this.authOptions());
  }

  me(): Observable<AppUser> {
    return this.http.get<AppUser>(`${this.baseUrl}/auth/me`, this.authOptions());
  }

  getGames(): Observable<AppGame[]> {
    return this.http.get<AppGame[]>(`${this.baseUrl}/games`);
  }

  discover(query?: string): Observable<AppUser[]> {
    let params = new HttpParams();

    if (query?.trim()) {
      params = params.set('query', query.trim());
    }

    return this.http.get<AppUser[]>(`${this.baseUrl}/discover`, {
      ...this.authOptions(),
      params,
    });
  }

  getMatches(): Observable<MatchRecord[]> {
    return this.http.get<MatchRecord[]>(`${this.baseUrl}/matches/me`, this.authOptions());
  }

  likeUser(targetUserId: number): Observable<MatchRecord[]> {
    return this.http.post<MatchRecord[]>(
      `${this.baseUrl}/matches/${targetUserId}/like`,
      {},
      this.authOptions()
    );
  }

  getConversation(otherUserId: number): Observable<DirectMessage[]> {
    return this.http.get<DirectMessage[]>(
      `${this.baseUrl}/messages/${otherUserId}`,
      this.authOptions()
    );
  }

  sendMessage(otherUserId: number, request: SendMessageRequest): Observable<DirectMessage> {
    return this.http.post<DirectMessage>(
      `${this.baseUrl}/messages/${otherUserId}`,
      request,
      this.authOptions()
    );
  }

  updateProfile(request: ProfileUpdateRequest): Observable<AppUser> {
    return this.http.put<AppUser>(`${this.baseUrl}/me/profile`, request, this.authOptions());
  }

  deleteProfile(): Observable<void> {
    return this.http.delete<void>(`${this.baseUrl}/me`, this.authOptions());
  }

  private authOptions() {
    const token = this.getStoredSessionToken();
    const headers = token
      ? new HttpHeaders({ Authorization: `Bearer ${token}` })
      : new HttpHeaders();

    return { headers };
  }
}
