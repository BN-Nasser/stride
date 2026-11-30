/** Z27: in-app account deletion, plan side. Local data removal is device work on the line; cloud deletion needs the
 *  provider's admin path and the store rules check (ASSUMED open decision). This module only builds an honest plan. */

export interface DeletionPlan { steps: { id: string; labelEn: string; labelAr: string; destructive: boolean }[]; confirmPhrase: { en: string; ar: string } }

export function buildDeletionPlan(hasCloudData: boolean): DeletionPlan {
  const steps: DeletionPlan['steps'] = [
    { id: 'export-reminder', labelEn: 'Offer a last backup export', labelAr: 'عرض نسخة احتياطية أخيرة', destructive: false },
    { id: 'stop-sync', labelEn: 'Stop sync on this device', labelAr: 'إيقاف المزامنة على هذا الجهاز', destructive: false },
    { id: 'delete-local', labelEn: 'Delete the data on this device', labelAr: 'حذف البيانات من هذا الجهاز', destructive: true },
  ];
  if (hasCloudData) {
    steps.push({ id: 'delete-cloud', labelEn: 'Delete the cloud data and the account', labelAr: 'حذف بيانات السحابة والحساب', destructive: true });
  }
  return { steps, confirmPhrase: { en: 'DELETE', ar: 'احذف' } };
}

/** Destructive steps require the typed confirm phrase (exact match per language). */
export function confirmMatches(input: string, plan: DeletionPlan): boolean {
  const t = input.trim();
  return t === plan.confirmPhrase.en || t === plan.confirmPhrase.ar;
}
