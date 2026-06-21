import { test, expect } from '@playwright/test';

const TEST_EMAIL = `test.e2e.${Date.now()}@example.com`;
const TEST_PASSWORD = 'ValidPass1';
const NEW_PASSWORD = 'ValidPw12'


test.beforeAll(async () => {
    await fetch('http://localhost:3000/register', {
        method:  'POST',
        headers: { 'Content-Type': 'application/json' },
        body:    JSON.stringify({ 
            email: TEST_EMAIL, 
            password: TEST_PASSWORD 
        }),
    });
});

test.describe('flujo feliz: /change-password', () => {
    
    test('rellenar y ver mensaje de exito', async ({ page }) => {
        await page.goto('/change-password');

        await expect(page).toHaveTitle(/Cambiar contraseña/);

        await page.fill('#email',  TEST_EMAIL);
        await page.fill('#currentPassword', TEST_PASSWORD);
        await page.fill('#newPassword', NEW_PASSWORD);

        await page.click('button[type="submit"]');

        await expect(page.locator('#result')).toContainText('tu contraseña ha sido actualizada');
    });
    
});

test.describe('Cambiar contraseña: Error', () => {
    
    test('muestra error cuando la contraseña actual es incorrecta', async ({ page }) => { 
        await page.goto('/change-password');

        await expect(page).toHaveTitle(/Cambiar contraseña/);

        await page.fill('#email',  TEST_EMAIL);
        await page.fill('#currentPassword', 'PwInvalid123');
        await page.fill('#newPassword', NEW_PASSWORD);

        await page.click('button[type="submit"]');

        await expect(page.locator('#result.error')).toContainText('Credenciales incorrectas');
    });
    
});