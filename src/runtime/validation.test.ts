import { describe, expect, test } from 'vitest';
import {
  validateDuration,
  validateHost,
  validateName,
  validatePort,
  validateReplicas,
} from './validation';

describe('validateHost (ComponentEndpoint.Host XValidation)', () => {
  test('accepts a bare hostname', () => {
    expect(validateHost('integration-test-control-plane')).toBeUndefined();
  });
  test('accepts a bare IP', () => {
    expect(validateHost('10.0.2.2')).toBeUndefined();
  });
  test('rejects a URL scheme', () => {
    expect(validateHost('https://10.0.2.2')).toBeDefined();
  });
  test('rejects empty', () => {
    expect(validateHost('')).toBe('Required');
    expect(validateHost(undefined)).toBe('Required');
  });
});

describe('validatePort', () => {
  test('accepts 1 and 65535', () => {
    expect(validatePort(1)).toBeUndefined();
    expect(validatePort(65535)).toBeUndefined();
  });
  test('rejects 0 and 65536', () => {
    expect(validatePort(0)).toBeDefined();
    expect(validatePort(65536)).toBeDefined();
  });
  test('rejects undefined (required)', () => {
    expect(validatePort(undefined)).toBe('Required');
  });
});

describe('validateReplicas', () => {
  test('undefined is fine (CRD default of 1 applies)', () => {
    expect(validateReplicas(undefined)).toBeUndefined();
  });
  test('rejects 0', () => {
    expect(validateReplicas(0)).toBeDefined();
  });
  test('accepts 1 and above', () => {
    expect(validateReplicas(1)).toBeUndefined();
    expect(validateReplicas(5)).toBeUndefined();
  });
});

describe('validateDuration (WorkerJoinTokenSpec.TTL - Go time.ParseDuration, not "d")', () => {
  test('accepts Go duration units', () => {
    expect(validateDuration('3h')).toBeUndefined();
    expect(validateDuration('168h')).toBeUndefined();
    expect(validateDuration('90m')).toBeUndefined();
  });
  test('rejects a bare "d" unit, unlike HANDOFF.md\'s literal "7d" suggestion', () => {
    expect(validateDuration('7d')).toBeDefined();
  });
});

describe('validateName (DNS-1123 subdomain)', () => {
  test('accepts a normal name', () => {
    expect(validateName('my-cluster')).toBeUndefined();
  });
  test('rejects uppercase and underscores', () => {
    expect(validateName('My_Cluster')).toBeDefined();
  });
});
