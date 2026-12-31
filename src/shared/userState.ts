const clearers = new Set<() => void>();
let signedInAs: string | null = null;

export function onUserChange(clear: () => void): void {
    clearers.add(clear);
}

export function clearUserState(): void {
    signedInAs = null;
    clearers.forEach((clear) => clear());
}

export function noteSignedIn(email: string): void {
    if (signedInAs !== null && signedInAs !== email) clearUserState();
    signedInAs = email;
}
