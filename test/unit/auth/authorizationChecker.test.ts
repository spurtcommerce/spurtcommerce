import * as express from 'express';
import { Container } from 'typedi';
import { In } from 'typeorm';
import { AuthService } from '../../../src/auth/AuthService';
import { authorizationChecker } from '../../../src/auth/authorizationChecker';

describe('AuthService & authorizationChecker role isolation', () => {
    afterEach(() => {
        Container.reset();
        jest.restoreAllMocks();
    });

    test('checkTokenExist filters by expectedUserType when provided', async () => {
        const findOne = jest.fn().mockResolvedValue({ id: 1, userType: 'vendor' });
        const authService = new AuthService(
            { info: jest.fn(), warn: jest.fn(), error: jest.fn(), debug: jest.fn() } as any,
            {} as any,
            {} as any,
            {} as any,
            { repository: { findOne } } as any,
            {} as any,
            {} as any,
            {} as any,
            {} as any
        );

        const Crypto = require('crypto-js');
        const { env } = require('../../../src/env');
        const encrypted = Crypto.AES.encrypt('raw-jwt-token', env.cryptoSecret).toString();
        const req = {
            header: jest.fn().mockReturnValue(`Bearer ${encrypted}`),
        } as unknown as express.Request;

        await authService.checkTokenExist(req, 'vendor');
        expect(findOne).toHaveBeenCalledWith({
            where: {
                token: 'raw-jwt-token',
                userType: 'vendor',
            },
        });

        await authService.checkTokenExist(req, ['admin', 'vendor']);
        expect(findOne).toHaveBeenCalledWith({
            where: {
                token: 'raw-jwt-token',
                userType: In(['admin', 'vendor']),
            },
        });
    });

    test('rejects customer token on vendor route even when vendor id matches', async () => {
        const mockAuthService = {
            parseBasicAuthFromRequest: jest.fn().mockResolvedValue({ id: 1, role: 'customer' }),
            checkTokenExist: jest.fn().mockResolvedValue({ id: 1, userType: 'customer' }),
            validateVendor: jest.fn().mockResolvedValue({ id: 1, isSuperVendor: 1 }),
            validateUSerCustomer: jest.fn().mockResolvedValue({ id: 1 }),
            validateUnapprovedVendor: jest.fn().mockResolvedValue({ id: 1 }),
            validateUser: jest.fn().mockResolvedValue({ userId: 1 }),
        };
        Container.set(AuthService, mockAuthService);

        const checker = authorizationChecker({} as any);
        const action: any = {
            request: {
                header: jest.fn().mockReturnValue(undefined),
            },
        };

        await expect(checker(action, ['vendor'])).resolves.toBe(false);
        expect(mockAuthService.checkTokenExist).toHaveBeenCalledWith(action.request, 'vendor');
        expect(mockAuthService.validateVendor).not.toHaveBeenCalled();

        await expect(checker(action, ['vendor-unapproved'])).resolves.toBe(false);
        expect(mockAuthService.validateUnapprovedVendor).not.toHaveBeenCalled();
    });

    test('rejects roleless token on vendor, customer, and admin routes', async () => {
        const mockAuthService = {
            parseBasicAuthFromRequest: jest.fn().mockResolvedValue({ id: 1, role: undefined }),
            checkTokenExist: jest.fn().mockResolvedValue({ id: 1 }),
            validateVendor: jest.fn().mockResolvedValue({ id: 1 }),
            validateUSerCustomer: jest.fn().mockResolvedValue({ id: 1 }),
            validateUser: jest.fn().mockResolvedValue({ userId: 1, userGroupId: 1 }),
        };
        Container.set(AuthService, mockAuthService);

        const checker = authorizationChecker({} as any);
        const action: any = {
            request: {
                header: jest.fn().mockReturnValue(undefined),
            },
        };

        await expect(checker(action, ['vendor'])).resolves.toBe(false);
        await expect(checker(action, ['customer'])).resolves.toBe(false);
        await expect(checker(action, ['admin'])).resolves.toBe(false);
        expect(mockAuthService.validateVendor).not.toHaveBeenCalled();
        expect(mockAuthService.validateUSerCustomer).not.toHaveBeenCalled();
        expect(mockAuthService.validateUser).not.toHaveBeenCalled();
    });

    test('allows vendor token on vendor route and rejects it on customer route', async () => {
        const mockAuthService = {
            parseBasicAuthFromRequest: jest.fn().mockResolvedValue({ id: 1, role: 'vendor' }),
            checkTokenExist: jest.fn().mockResolvedValue({ id: 1, userType: 'vendor' }),
            validateVendor: jest.fn().mockResolvedValue({ id: 1, isSuperVendor: 1 }),
            validateUSerCustomer: jest.fn().mockResolvedValue({ id: 1 }),
        };
        Container.set(AuthService, mockAuthService);

        const checker = authorizationChecker({} as any);
        const action: any = {
            request: {
                header: jest.fn().mockReturnValue(undefined),
            },
        };

        await expect(checker(action, ['vendor'])).resolves.toBe(true);
        expect(mockAuthService.validateVendor).toHaveBeenCalledWith(1);

        await expect(checker(action, ['customer'])).resolves.toBe(false);
        expect(mockAuthService.validateUSerCustomer).not.toHaveBeenCalled();
    });
});
