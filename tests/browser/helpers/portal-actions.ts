import {expect,type Page} from '@playwright/test';
export async function answerDiscard(page:Page,leave:boolean){const dialog=page.getByRole('dialog',{name:/Tinggalkan perubahan\?|Leave your changes\?/});await expect(dialog).toBeVisible();await dialog.getByRole('button',{name:leave?/^(Ya, tinggalkan|Yes, leave)$/:/^(Batal|Cancel)$/}).click();await expect(dialog).not.toBeVisible();}
// The workspace frame (spec 01): the bingkai rail from 1024px, a bottom bar below it. Only one of the two is visible at a time.
export const mainNav=(page:Page)=>page.locator('nav.ut-nav:visible');
export async function goNav(page:Page,name:RegExp|string){await mainNav(page).getByRole('link',{name}).click();}
export async function openAccount(page:Page){await page.locator('.ut-account:visible').click();const dialog=page.getByRole('dialog',{name:/^(Akun|Account)$/});await expect(dialog).toBeVisible();return dialog;}
export async function openSettings(page:Page){const dialog=await openAccount(page);await dialog.getByRole('link',{name:/^(Pengaturan|Settings)$/}).click();}
export async function openInbox(page:Page){await goNav(page,/^(Kotak masuk|Inbox)/);}
// Everything outside the five destinations: the Lainnya sheet, or the account menu for roles whose five fill the bar.
export async function openMore(page:Page){const more=mainNav(page).locator('button.ut-nav-item');if(await more.count()){await more.click();const sheet=page.getByRole('dialog',{name:/^(Lainnya|Other|Others|More)$/});await expect(sheet).toBeVisible();return sheet;}return openAccount(page);}
export async function logout(page:Page){const dialog=await openAccount(page);await dialog.getByRole('button',{name:/^(Keluar|Sign out)$/}).click();await page.waitForURL('**/masuk');}
