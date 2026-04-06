import { Component, computed, inject, OnInit, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule } from '@angular/forms';
import {
  AppGame,
  AppUser,
  AuthResponse,
  DirectMessage,
  MatchRecord,
  MvpApiService,
  ProfileUpdateRequest,
  SignupRequest,
} from './service/mvp-api.service';

type AuthMode = 'login' | 'signup';
type AppView = 'discover' | 'matches' | 'profile';

@Component({
  selector: 'app-root',
  imports: [ReactiveFormsModule],
  templateUrl: './app.component.html',
  styleUrls: ['./app.component.scss']
})
export class App implements OnInit {
  private readonly fb = inject(FormBuilder);
  private readonly api = inject(MvpApiService);
  readonly consoleOptions = [
    { id: 1, label: 'PlayStation', blurb: 'Console-first multiplayer and cross-platform squads' },
    { id: 2, label: 'Nintendo', blurb: 'Party nights, co-op sessions, and handheld-friendly play' },
    { id: 3, label: 'Xbox', blurb: 'Game Pass-heavy libraries and competitive team play' },
    { id: 4, label: 'PC', blurb: 'Discord nights, ranked queues, and wider game access' },
  ];

  readonly authMode = signal<AuthMode>('login');
  readonly activeView = signal<AppView>('discover');
  readonly currentUser = signal<AppUser | null>(null);
  readonly games = signal<AppGame[]>([]);
  readonly discoverUsers = signal<AppUser[]>([]);
  readonly matches = signal<MatchRecord[]>([]);
  readonly messages = signal<DirectMessage[]>([]);
  readonly selectedMatchUserId = signal<number | null>(null);
  readonly isBooting = signal(true);
  readonly isSubmittingAuth = signal(false);
  readonly isLoadingDiscover = signal(false);
  readonly isLoadingMatches = signal(false);
  readonly isLoadingMessages = signal(false);
  readonly isLoadingCatalog = signal(false);
  readonly authError = signal('');
  readonly authNotice = signal('');
  readonly workspaceError = signal('');
  readonly workspaceNotice = signal('');

  readonly loginForm = this.fb.group({
    email: [''],
    password: [''],
  });

  readonly signupForm = this.fb.group({
    firstName: [''],
    lastName: [''],
    dob: [''],
    email: [''],
    gamertag: [''],
    consoleId: [4],
    aboutUser: [''],
    gameIds: [[] as number[]],
    password: [''],
  });

  readonly profileForm = this.fb.group({
    firstName: [''],
    lastName: [''],
    dob: [''],
    gamertag: [''],
    consoleId: [4],
    aboutUser: [''],
    gameIds: [[] as number[]],
  });

  readonly messageForm = this.fb.group({
    messageBody: [''],
  });

  readonly selectedMatch = computed(() => {
    const selectedUserId = this.selectedMatchUserId();
    if (!selectedUserId) {
      return null;
    }

    return this.matches().find(
      match => this.getCounterpartUser(match)?.userId === selectedUserId
    ) ?? null;
  });

  readonly currentDiscoverUser = computed(() => this.discoverUsers()[0] ?? null);
  readonly queuedDiscoverUsers = computed(() => this.discoverUsers().slice(1, 4));
  readonly discoverCount = computed(() => this.discoverUsers().length);
  readonly matchCount = computed(() => this.matches().length);
  readonly catalogCount = computed(() => this.games().length);
  readonly selectedSignupGameTitles = computed(() =>
    this.getGameTitlesFromIds(this.getSelectedGameIds('signup'))
  );
  readonly selectedProfileGameTitles = computed(() =>
    this.getGameTitlesFromIds(this.getSelectedGameIds('profile'))
  );
  readonly currentDiscoverSharedGames = computed(() =>
    this.getSharedGameTitles(this.currentDiscoverUser())
  );
  readonly currentDiscoverLibrary = computed(() =>
    this.getGameTitles(this.currentDiscoverUser())
  );
  readonly currentDiscoverCompatibility = computed(() =>
    this.getCompatibilityScore(this.currentDiscoverUser())
  );

  ngOnInit(): void {
    this.loadGames();
    this.restoreSession();
  }

  switchAuthMode(mode: AuthMode): void {
    this.authMode.set(mode);
    this.authError.set('');
    this.authNotice.set('');
  }

  signIn(): void {
    const email = this.loginForm.value.email?.trim() ?? '';
    const password = this.loginForm.value.password?.trim() ?? '';

    if (!email || !password) {
      this.authError.set('Enter your WSU email and password to continue.');
      return;
    }

    this.isSubmittingAuth.set(true);
    this.authError.set('');
    this.authNotice.set('');

    this.api.login({ email, password }).subscribe({
      next: response => {
        this.handleAuthSuccess(response, 'Welcome back to GamerMatch.');
      },
      error: error => {
        this.isSubmittingAuth.set(false);
        this.authError.set(error?.error?.message ?? 'Unable to sign in right now.');
      }
    });
  }

  signUp(): void {
    const request: SignupRequest = {
      firstName: this.signupForm.value.firstName?.trim() ?? '',
      lastName: this.signupForm.value.lastName?.trim() ?? '',
      dob: this.signupForm.value.dob ?? '',
      email: this.signupForm.value.email?.trim() ?? '',
      gamertag: this.signupForm.value.gamertag?.trim() ?? '',
      consoleId: Number(this.signupForm.value.consoleId ?? 4),
      aboutUser: this.signupForm.value.aboutUser?.trim() ?? '',
      gameIds: this.getSelectedGameIds('signup'),
      password: this.signupForm.value.password?.trim() ?? '',
    };

    if (!this.canSignUp()) {
      this.authError.set(
        'Complete the required profile fields, use a WSU email, and choose at least one game.'
      );
      return;
    }

    this.isSubmittingAuth.set(true);
    this.authError.set('');
    this.authNotice.set('');

    this.api.signUp(request).subscribe({
      next: response => {
        this.handleAuthSuccess(response, 'Your WSU gamer profile is live.');
      },
      error: error => {
        this.isSubmittingAuth.set(false);
        const message = error?.error?.message ?? 'Unable to create your account right now.';
        this.authError.set(typeof message === 'string' ? message : JSON.stringify(message));
      }
    });
  }

  signOut(): void {
    this.api.logout().subscribe({
      next: () => this.resetSession(),
      error: () => this.resetSession(),
    });
  }

  searchPlayers(query: string): void {
    this.workspaceError.set('');
    this.workspaceNotice.set('');
    this.isLoadingDiscover.set(true);

    this.api.discover(query).subscribe({
      next: users => {
        this.discoverUsers.set(users);
        this.isLoadingDiscover.set(false);
      },
      error: error => {
        this.isLoadingDiscover.set(false);
        this.workspaceError.set(error?.error?.message ?? 'Unable to search for players right now.');
      }
    });
  }

  likeUser(targetUserId: number): void {
    const previousMatchCount = this.matches().length;
    this.workspaceError.set('');
    this.workspaceNotice.set('');

    this.api.likeUser(targetUserId).subscribe({
      next: matches => {
        this.matches.set(matches);
        this.removeDiscoverUser(targetUserId);
        if (matches.length > previousMatchCount) {
          this.workspaceNotice.set('It looks like you made a new match. Start the conversation.');
          const newestMatch = matches[matches.length - 1];
          const counterpart = this.getCounterpartUser(newestMatch);
          if (counterpart) {
            this.activeView.set('matches');
            this.selectMatch(counterpart.userId);
          }
        } else {
          this.workspaceNotice.set('Like sent. A match will unlock messaging once they like you back.');
        }
      },
      error: error => {
        this.workspaceError.set(error?.error?.message ?? 'Unable to send that like right now.');
      }
    });
  }

  passCurrentUser(): void {
    const currentDiscoverUser = this.currentDiscoverUser();
    if (!currentDiscoverUser) {
      return;
    }

    this.removeDiscoverUser(currentDiscoverUser.userId);
    this.workspaceError.set('');
    this.workspaceNotice.set(`${currentDiscoverUser.gamertag} was skipped for now.`);
  }

  likeCurrentUser(): void {
    const currentDiscoverUser = this.currentDiscoverUser();
    if (!currentDiscoverUser) {
      return;
    }

    this.likeUser(currentDiscoverUser.userId);
  }

  refreshDiscoverDeck(): void {
    this.loadDiscoverUsers();
  }

  selectMatch(otherUserId: number): void {
    this.selectedMatchUserId.set(otherUserId);
    this.workspaceError.set('');
    this.isLoadingMessages.set(true);

    this.api.getConversation(otherUserId).subscribe({
      next: messages => {
        this.messages.set(messages);
        this.isLoadingMessages.set(false);
      },
      error: error => {
        this.messages.set([]);
        this.isLoadingMessages.set(false);
        this.workspaceError.set(error?.error?.message ?? 'Unable to load this conversation.');
      }
    });
  }

  sendMessage(): void {
    const selectedUserId = this.selectedMatchUserId();
    const messageBody = this.messageForm.value.messageBody?.trim() ?? '';

    if (!selectedUserId || !messageBody) {
      return;
    }

    this.workspaceError.set('');

    this.api.sendMessage(selectedUserId, { messageBody }).subscribe({
      next: message => {
        this.messages.update(current => [...current, message]);
        this.messageForm.reset({ messageBody: '' });
      },
      error: error => {
        this.workspaceError.set(error?.error?.message ?? 'Unable to send your message.');
      }
    });
  }

  saveProfile(): void {
    const request: ProfileUpdateRequest = {
      firstName: this.profileForm.value.firstName?.trim() ?? '',
      lastName: this.profileForm.value.lastName?.trim() ?? '',
      dob: this.profileForm.value.dob ?? '',
      gamertag: this.profileForm.value.gamertag?.trim() ?? '',
      consoleId: Number(this.profileForm.value.consoleId ?? 4),
      aboutUser: this.profileForm.value.aboutUser?.trim() ?? '',
      gameIds: this.getSelectedGameIds('profile'),
    };

    if (!this.canSaveProfile()) {
      this.workspaceError.set(
        'Keep your core profile fields filled in and choose at least one game before saving.'
      );
      return;
    }

    this.workspaceError.set('');
    this.workspaceNotice.set('');

    this.api.updateProfile(request).subscribe({
      next: user => {
        this.currentUser.set(user);
        this.patchProfileForm(user);
        this.workspaceNotice.set('Your profile has been updated.');
        this.loadDiscoverUsers();
        this.loadMatches();
      },
      error: error => {
        this.workspaceError.set(error?.error?.message ?? 'Unable to save your profile right now.');
      }
    });
  }

  deleteProfile(): void {
    const confirmed = window.confirm(
      'Delete your GamerMatch profile? This will remove your profile, matches, and messages.'
    );

    if (!confirmed) {
      return;
    }

    this.api.deleteProfile().subscribe({
      next: () => this.resetSession(),
      error: error => {
        this.workspaceError.set(error?.error?.message ?? 'Unable to delete your profile right now.');
      }
    });
  }

  trackUserById(index: number, user: AppUser): number {
    return user.userId;
  }

  trackMessageById(index: number, message: DirectMessage): number {
    return message.messageId;
  }

  trackGameById(index: number, game: AppGame): number {
    return game.gameId;
  }

  canSignIn(): boolean {
    const email = this.loginForm.value.email?.trim() ?? '';
    const password = this.loginForm.value.password?.trim() ?? '';
    return Boolean(email && password);
  }

  canSignUp(): boolean {
    return Boolean(
      this.signupForm.value.firstName?.trim()
      && this.signupForm.value.lastName?.trim()
      && this.signupForm.value.dob
      && this.signupForm.value.gamertag?.trim()
      && this.signupForm.value.password?.trim()
      && this.signupForm.value.password!.trim().length >= 8
      && this.isAllowedWsuEmail(this.signupForm.value.email?.trim() ?? '')
      && this.getSelectedGameIds('signup').length > 0
    );
  }

  canSaveProfile(): boolean {
    return Boolean(
      this.profileForm.value.firstName?.trim()
      && this.profileForm.value.lastName?.trim()
      && this.profileForm.value.dob
      && this.profileForm.value.gamertag?.trim()
      && this.getSelectedGameIds('profile').length > 0
    );
  }

  canSendMessage(): boolean {
    return Boolean(
      this.selectedMatchUserId()
      && this.messageForm.value.messageBody?.trim()
    );
  }

  getCounterpartUser(match: MatchRecord): AppUser | null {
    const currentUser = this.currentUser();
    if (!currentUser) {
      return null;
    }

    return match.user1.userId === currentUser.userId ? match.user2 : match.user1;
  }

  getConsoleLabel(consoleId?: number): string {
    const labels: Record<number, string> = {
      1: 'PlayStation',
      2: 'Nintendo',
      3: 'Xbox',
      4: 'PC',
    };

    if (!consoleId) {
      return 'Console not set';
    }

    return labels[consoleId] ?? `Console ${consoleId}`;
  }

  getGameTitles(user: AppUser | null): string[] {
    if (!user?.gameIds?.length) {
      return [];
    }

    return this.getGameTitlesFromIds(user.gameIds);
  }

  getSharedGameTitles(user: AppUser | null): string[] {
    const currentGameIds = new Set(this.currentUser()?.gameIds ?? []);
    const sharedGameIds = (user?.gameIds ?? []).filter(gameId => currentGameIds.has(gameId));
    return this.getGameTitlesFromIds(sharedGameIds);
  }

  getCompatibilityScore(user: AppUser | null): number {
    const targetGameIds = user?.gameIds ?? [];
    if (!targetGameIds.length) {
      return 48;
    }

    const currentGameIds = new Set(this.currentUser()?.gameIds ?? []);
    const sharedGames = targetGameIds.filter(gameId => currentGameIds.has(gameId)).length;
    const libraryBlend = Math.min(targetGameIds.length, 6) * 6;
    return Math.min(98, 52 + sharedGames * 16 + libraryBlend);
  }

  getPlayerAge(user: AppUser | null): number | null {
    if (!user?.dob) {
      return null;
    }

    const birthDate = new Date(user.dob);
    if (Number.isNaN(birthDate.getTime())) {
      return null;
    }

    const now = new Date();
    let age = now.getFullYear() - birthDate.getFullYear();
    const beforeBirthday =
      now.getMonth() < birthDate.getMonth()
      || (now.getMonth() === birthDate.getMonth() && now.getDate() < birthDate.getDate());

    if (beforeBirthday) {
      age -= 1;
    }

    return age >= 0 ? age : null;
  }

  getPlayerHeadline(user: AppUser | null): string {
    const sharedGames = this.getSharedGameTitles(user).length;

    if (sharedGames >= 3) {
      return 'Strong overlap for duo queues, ranked sessions, and repeat squads.';
    }

    if (sharedGames >= 1) {
      return 'Good overlap already, with room to expand into new games together.';
    }

    return 'Fresh energy for your feed with a different library and play style.';
  }

  formatTimestamp(timestamp: string): string {
    return new Date(timestamp).toLocaleString();
  }

  getInitials(user: AppUser | null): string {
    if (!user) {
      return 'GM';
    }

    return `${user.firstName?.[0] ?? ''}${user.lastName?.[0] ?? ''}`.toUpperCase();
  }

  toggleGameSelection(formKey: 'signup' | 'profile', gameId: number): void {
    const selectedGameIds = this.getSelectedGameIds(formKey);
    const nextGameIds = selectedGameIds.includes(gameId)
      ? selectedGameIds.filter(existingId => existingId !== gameId)
      : [...selectedGameIds, gameId];

    if (formKey === 'signup') {
      this.signupForm.patchValue({ gameIds: nextGameIds });
      return;
    }

    this.profileForm.patchValue({ gameIds: nextGameIds });
  }

  isGameSelected(formKey: 'signup' | 'profile', gameId: number): boolean {
    return this.getSelectedGameIds(formKey).includes(gameId);
  }

  private restoreSession(): void {
    const sessionToken = this.api.getStoredSessionToken();

    if (!sessionToken) {
      this.isBooting.set(false);
      return;
    }

    this.api.me().subscribe({
      next: user => {
        this.currentUser.set(user);
        this.patchProfileForm(user);
        this.loadWorkspaceData();
      },
      error: () => {
        this.resetSession();
      }
    });
  }

  private handleAuthSuccess(response: AuthResponse, notice: string): void {
    this.api.storeSessionToken(response.sessionToken);
    this.currentUser.set(response.user);
    this.patchProfileForm(response.user);
    this.authError.set('');
    this.authNotice.set(notice);
    this.loginForm.reset();
    this.signupForm.reset({
      firstName: '',
      lastName: '',
      dob: '',
      email: '',
      gamertag: '',
      consoleId: 4,
      aboutUser: '',
      gameIds: [],
      password: '',
    });
    this.loadWorkspaceData();
  }

  private loadWorkspaceData(): void {
    this.activeView.set('discover');
    this.isBooting.set(false);
    this.isSubmittingAuth.set(false);
    this.loadDiscoverUsers();
    this.loadMatches();
  }

  private loadGames(): void {
    this.isLoadingCatalog.set(true);
    this.api.getGames().subscribe({
      next: games => {
        this.games.set(games);
        this.isLoadingCatalog.set(false);
      },
      error: () => {
        this.isLoadingCatalog.set(false);
        this.workspaceError.set('Unable to load the game catalog.');
      }
    });
  }

  private loadDiscoverUsers(): void {
    this.isLoadingDiscover.set(true);
    this.api.discover().subscribe({
      next: users => {
        this.discoverUsers.set(users);
        this.isLoadingDiscover.set(false);
      },
      error: error => {
        this.discoverUsers.set([]);
        this.isLoadingDiscover.set(false);
        this.workspaceError.set(error?.error?.message ?? 'Unable to load discoverable players.');
      }
    });
  }

  private loadMatches(): void {
    this.isLoadingMatches.set(true);
    this.api.getMatches().subscribe({
      next: matches => {
        this.matches.set(matches);
        this.isLoadingMatches.set(false);

        const selectedUserId = this.selectedMatchUserId();
        const stillSelected = matches.some(
          match => this.getCounterpartUser(match)?.userId === selectedUserId
        );

        if (stillSelected && selectedUserId) {
          this.selectMatch(selectedUserId);
          return;
        }

        const firstCounterpart = this.getCounterpartUser(matches[0] ?? null as any);
        if (firstCounterpart) {
          this.selectMatch(firstCounterpart.userId);
        } else {
          this.selectedMatchUserId.set(null);
          this.messages.set([]);
        }
      },
      error: error => {
        this.matches.set([]);
        this.messages.set([]);
        this.selectedMatchUserId.set(null);
        this.isLoadingMatches.set(false);
        if (error?.status && error.status !== 404) {
          this.workspaceError.set(error?.error?.message ?? 'Unable to load your matches.');
        }
      }
    });
  }

  private patchProfileForm(user: AppUser): void {
    this.profileForm.patchValue({
      firstName: user.firstName ?? '',
      lastName: user.lastName ?? '',
      dob: user.dob ?? '',
      gamertag: user.gamertag ?? '',
      consoleId: user.consoleId ?? 4,
      aboutUser: user.aboutUser ?? '',
      gameIds: user.gameIds ?? [],
    });
  }

  private resetSession(): void {
    this.api.clearSessionToken();
    this.currentUser.set(null);
    this.games.set([]);
    this.discoverUsers.set([]);
    this.matches.set([]);
    this.messages.set([]);
    this.selectedMatchUserId.set(null);
    this.authMode.set('login');
    this.activeView.set('discover');
    this.isBooting.set(false);
    this.isSubmittingAuth.set(false);
    this.isLoadingDiscover.set(false);
    this.isLoadingMatches.set(false);
    this.isLoadingMessages.set(false);
    this.authError.set('');
    this.authNotice.set('');
    this.workspaceError.set('');
    this.workspaceNotice.set('');
    this.loginForm.reset();
    this.signupForm.reset({
      firstName: '',
      lastName: '',
      dob: '',
      email: '',
      gamertag: '',
      consoleId: 4,
      aboutUser: '',
      gameIds: [],
      password: '',
    });
    this.profileForm.reset({
      firstName: '',
      lastName: '',
      dob: '',
      gamertag: '',
      consoleId: 4,
      aboutUser: '',
      gameIds: [],
    });
    this.messageForm.reset({ messageBody: '' });
  }

  private getSelectedGameIds(formKey: 'signup' | 'profile'): number[] {
    const source =
      formKey === 'signup' ? this.signupForm.value.gameIds : this.profileForm.value.gameIds;

    return (source ?? [])
      .map(gameId => Number(gameId))
      .filter(gameId => Number.isInteger(gameId) && gameId > 0);
  }

  private getGameTitlesFromIds(gameIds: number[]): string[] {
    if (!gameIds.length) {
      return [];
    }

    const gameMap = new Map(this.games().map(game => [game.gameId, game.gameTitle]));
    return gameIds
      .map(gameId => gameMap.get(gameId))
      .filter((title): title is string => Boolean(title));
  }

  private isAllowedWsuEmail(email: string): boolean {
    const normalizedEmail = email.trim().toLowerCase();
    return normalizedEmail.endsWith('@wright.edu') || normalizedEmail.endsWith('@mail.wright.edu');
  }

  private removeDiscoverUser(userId: number): void {
    this.discoverUsers.update(users => users.filter(user => user.userId !== userId));
  }
}
