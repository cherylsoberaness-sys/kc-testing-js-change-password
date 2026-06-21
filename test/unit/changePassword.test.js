import { describe, it, expect, vi, beforeEach, afterEach } from "vitest"
import { changePassword } from "../../src/services/userService"

vi.mock('../../src/infra/hashPassword.js');
vi.mock('../../src/infra/userRepository.js');

import * as hashPasswordModule from '../../src/infra/hashPassword.js';
import * as userRepository from '../../src/infra/userRepository.js';

const CURRENT_PASSWORD = 'Cucu1234';
const VALID_NEW_PASSWORD = "Cucu12345"
const VALID_EMAIL     = 'palomah@gmail.com';
const HASHED_PASSWORD = '$2b$10$hashedValueSimulado';
const EXISTING_USER = {
    id: 'uuid-generado-123',
    username: 'palomah',
    email: VALID_EMAIL,
    password: HASHED_PASSWORD,
    createdAt: '2024-01-01T00:00:00.000Z'
};

const UPDATED_USER = {
  id: 'uuid-generado-123', username: 'palomah',
  email: VALID_EMAIL, password: HASHED_PASSWORD,
  createdAt: '2024-01-01T00:00:00.000Z',
};

beforeEach(() => {
    vi.clearAllMocks();

    hashPasswordModule.hashPassword.mockResolvedValue(HASHED_PASSWORD);
    hashPasswordModule.comparePassword.mockResolvedValue(true);
    userRepository.findOne.mockResolvedValue(EXISTING_USER);
    userRepository.updateOne.mockResolvedValue(UPDATED_USER);
});



describe('changePassword - flujo feliz (200)', () => { 
    
    it('devuelve el usuario sin password cuando todo es correcto', async () => {
        const result = await changePassword({ 
            email: VALID_EMAIL, 
            currentPassword: CURRENT_PASSWORD, 
            newPassword: VALID_NEW_PASSWORD
        });

        expect(result).not.toHaveProperty('password');
    })

    it('llama a comparePassword con la contraseña actual en texto plano', async () => {
        const result = await changePassword({ 
            email: VALID_EMAIL, 
            currentPassword: CURRENT_PASSWORD, 
            newPassword: VALID_NEW_PASSWORD
        });

        expect(hashPasswordModule.comparePassword).toHaveBeenCalledWith(CURRENT_PASSWORD, EXISTING_USER.password);
    });

    it('llama a updateOne con el hash de la nueva contraseña', async () => {
        const result = await changePassword({ 
            email: VALID_EMAIL, 
            currentPassword: CURRENT_PASSWORD, 
            newPassword: VALID_NEW_PASSWORD
        });

        expect(userRepository.updateOne).toHaveBeenCalledWith({id: EXISTING_USER.id}, { password: HASHED_PASSWORD });
    });
});

describe('changePassword — INVALID_CREDENTIALS (401)', () => {


    it('lanza 401 si el usuario no existe', async () => {

        userRepository.findOne.mockResolvedValueOnce(null);

        await expect(changePassword({
            email: 'no_existe@gmail.com',
            currentPassword: CURRENT_PASSWORD,
            newPassword: VALID_NEW_PASSWORD
        })).rejects.toMatchObject({ code: 'INVALID_CREDENTIALS', status: 401 })
    });

    it('lanza 401 si la contrasena actual no coincide', async () => {
        

        hashPasswordModule.comparePassword.mockResolvedValueOnce(false);

        await expect(changePassword({
            email: VALID_EMAIL,
            currentPassword: 'InvalidPw12',
            newPassword: VALID_NEW_PASSWORD
        })).rejects.toMatchObject({ code: 'INVALID_CREDENTIALS', status: 401 })
        

    });
});


describe('changePassword — VALIDATION (422)', () => {

    it('lanza 422 si la nueva contrasena es igual a la actual', async () => {
        await expect(changePassword({
            email: VALID_EMAIL,
            currentPassword: CURRENT_PASSWORD,
            newPassword: CURRENT_PASSWORD
        })).rejects.toMatchObject({ code: 'VALIDATION', status: 422, message: 'La nueva contrasena debe ser distinta a la actual'})

        expect(hashPasswordModule.hashPassword).not.toHaveBeenCalled();
        expect(userRepository.updateOne).not.toHaveBeenCalled();    
    });

    it('lanza 422 si la nueva contrasena no cumple la politica', async () => {
        await expect(changePassword({
            email: VALID_EMAIL,
            currentPassword: CURRENT_PASSWORD,
            newPassword: 'invalidpw'
        })).rejects.toMatchObject({ code: 'VALIDATION', status: 422, message: 'La contraseña no cumple el formato'});

        expect(hashPasswordModule.hashPassword).not.toHaveBeenCalled();
        expect(userRepository.updateOne).not.toHaveBeenCalled();
    });

    it('el error 422 por politica incluye details con los mensajes de reglas incumplidas', async () => {
        let error;
        try {
            await changePassword({
                email: VALID_EMAIL,
                currentPassword: CURRENT_PASSWORD,
                newPassword: 'invalidpw'
            });
        } catch (e) {
            error = e
        }

        expect(error.status).toBe(422);
        expect(error).toHaveProperty('details');
        expect(error.details.length).toBeGreaterThan(0);
        expect(error.details).toContain('Debe contener al menos una letra mayúscula');
        expect(error.details).toContain('Debe contener al menos un número');

    });
})