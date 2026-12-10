import {expect,type Page} from '@playwright/test';
export async function answerDiscard(page:Page,leave:boolean){const dialog=page.getByRole('dialog',{name:/Tinggalkan perubahan\?|Leave your changes\?/});await expect(dialog).toBeVisible();await dialog.getByRole('button',{name:leave?/^(Ya, tinggalkan|Yes, leave)$/:/^(Batal|Cancel)$/}).click();await expect(dialog).not.toBeVisible();}
export async function openSettings(page:Page){
 const link=page.locator('.sidebar .nav-link[href="/settings"]');
 if(!await page.locator('.sidebar').isVisible()||await page.locator('.sidebar').getAttribute('inert')!==null)await page.getByRole('button',{name:/^(Buka navigasi|Open navigation)$/}).click();
 if(!await link.isVisible())await page.locator('.nav-group-toggle').filter({hasText:/^(Akun|Account)$/}).click();
 await link.click();
}
