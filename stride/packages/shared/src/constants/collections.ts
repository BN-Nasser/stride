/** Firestore: single-document sync path used by all Stride clients */
export const STRIDE_APP_DOC = "my-life-pro" as const;

export function userAppDocPath(uid: string): string {
  return `users/${uid}/apps/${STRIDE_APP_DOC}`;
}
