import { describe, it, expect, beforeEach } from 'vitest';
import request from 'supertest';

import app from '../../src/app.js';
import { reset } from '../../src/infra/fakeDb.js';

const TEST_EMAIL = 'login.test@example.com';
const TEST_PASSWORD = 'ValidPass1';
const NEW_PASSWORD = 'ValidPw12'

async function updatePassword(email, currentPassword, newPassword) {
    return request(app)
        .post('/change-password')
        .send({ email, currentPassword, newPassword });    
}

async function registerUser(email, password) {
    return request(app)
        .post('/register')
        .send({ email, password });
}

async function loginUser(email, password) {
    return request(app)
        .post('/login')
        .send({ email, password });
}

beforeEach( async () => {
    await reset();

    await registerUser(TEST_EMAIL, TEST_PASSWORD);
});


describe('POST /change-password — flujo feliz', () => {
    it('devuelve 200 con el usuario sin password (CA1)', async () => {
        const res = await updatePassword(TEST_EMAIL, TEST_PASSWORD, NEW_PASSWORD);

        expect(res.status).toBe(200);
        expect(res.body).not.toHaveProperty('password');
    });

    it('tras el cambio, el login funciona con la nueva contrasena (CA5)', async () => {
        await updatePassword(TEST_EMAIL, TEST_PASSWORD, NEW_PASSWORD);
        
        const res = await loginUser(TEST_EMAIL, NEW_PASSWORD);

        expect(res.status).toBe(200);
        expect(res.body).toHaveProperty('email', TEST_EMAIL);
        expect(res.body).not.toHaveProperty('password');
    });

    it('tras el cambio, el login falla con la contrasena vieja (CA5)', async () => {
        await updatePassword(TEST_EMAIL, TEST_PASSWORD, NEW_PASSWORD);

        const res = await loginUser(TEST_EMAIL, TEST_PASSWORD);

        expect(res.status).toBe(401);
        expect(res.body).toHaveProperty('error');
    });

});

describe('POST /change-password — errores', () => {
    it('devuelve 401 si la contrasena actual es incorrecta (CA2)', async () => {
        const res = await updatePassword(TEST_EMAIL, 'InvalidPw12', NEW_PASSWORD);

        expect(res.status).toBe(401);
        expect(res.body).toHaveProperty('error');
    });

    it('devuelve 422 si la nueva contrasena no cumple la politica (CA3)', async () => {
        const res = await updatePassword(TEST_EMAIL, TEST_PASSWORD, 'Password');

        expect(res.status).toBe(422);
        expect(res.body).toHaveProperty('error');
        expect(res.body).toHaveProperty('details');
        expect(Array.isArray(res.body.details)).toBe(true);
        expect(res.body.details.length).toBeGreaterThan(0);
    });

    it('devuelve 422 si la nueva contrasena es igual a la actual (CA4)', async () => {

        const res = await updatePassword(TEST_EMAIL, TEST_PASSWORD, TEST_PASSWORD);

        expect(res.status).toBe(422);
        expect(res.body).toHaveProperty('error');
        expect(res.body.error).toContain('La nueva contrasena debe ser distinta a la actual');
    })

});