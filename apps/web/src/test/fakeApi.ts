import { vi } from 'vitest';
import type { PatientsApi } from '../api/patientsApi';
import type { Patient } from '../types/patient';

export const priya: Patient = {
  id: 'p-1',
  firstName: 'Priya',
  lastName: 'Raman',
  dateOfBirth: '1986-03-14',
  sex: 'Female',
  language: 'English',
  phone: '07700 900123',
  email: 'priya.raman@example.com',
  address: '12 Alder Court, Leeds LS6 2QB',
  emergencyContact: 'Arjun Raman, 07700 900588',
  reviewFlag: false,
  version: 1,
  updatedAt: '2026-12-22T10:00:00.000Z',
  updatedByName: null,
  createdAt: '2026-12-22T10:00:00.000Z',
};

export const marcus: Patient = {
  ...priya,
  id: 'p-2',
  firstName: 'Marcus',
  lastName: 'Delaney',
  dateOfBirth: '1971-11-02',
  sex: 'Male',
  phone: '07700 900456',
  email: 'm.delaney@example.com',
};

export function fakeApi(overrides: Partial<PatientsApi> = {}): PatientsApi {
  return {
    getMe: vi.fn().mockResolvedValue(priya),
    updateMe: vi.fn(),
    getById: vi.fn().mockResolvedValue(marcus),
    update: vi.fn(),
    create: vi.fn(),
    exportData: vi.fn(),
    deleteData: vi.fn(),
    ...overrides,
  };
}
