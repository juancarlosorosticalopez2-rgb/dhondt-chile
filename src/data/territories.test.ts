import { describe, expect, it } from 'vitest';
import {
  ALL_TERRITORIES,
  CIRCUNSCRIPCIONES,
  DIPUTADOS_TOTAL,
  DISTRITOS,
  SENADORES_TOTAL,
} from './territories';

describe('catálogo territorial', () => {
  it('cubre los 28 distritos y suma 155 escaños', () => {
    expect(DISTRITOS).toHaveLength(28);
    expect(DIPUTADOS_TOTAL).toBe(155);
    expect(new Set(DISTRITOS.map((territory) => territory.number)).size).toBe(28);
    DISTRITOS.forEach((territory) => {
      expect(territory.magnitude).toBeGreaterThanOrEqual(3);
      expect(territory.magnitude).toBeLessThanOrEqual(8);
    });
  });

  it('cubre las 16 circunscripciones y suma 50 escaños', () => {
    expect(CIRCUNSCRIPCIONES).toHaveLength(16);
    expect(SENADORES_TOTAL).toBe(50);
    expect(new Set(CIRCUNSCRIPCIONES.map((territory) => territory.number)).size).toBe(16);
    CIRCUNSCRIPCIONES.forEach((territory) => {
      expect(territory.magnitude).toBeGreaterThanOrEqual(2);
      expect(territory.magnitude).toBeLessThanOrEqual(5);
    });
  });

  it('mantiene los 155 escaños con la asignación anterior', () => {
    const previous = DISTRITOS.reduce(
      (sum, territory) => sum + (territory.previousMagnitude ?? territory.magnitude),
      0,
    );
    expect(previous).toBe(155);
  });

  it('representa las 16 regiones en ambos sistemas', () => {
    expect(new Set(DISTRITOS.map((territory) => territory.region)).size).toBe(16);
    expect(new Set(CIRCUNSCRIPCIONES.map((territory) => territory.region)).size).toBe(16);
  });

  it('tiene identificadores únicos', () => {
    expect(new Set(ALL_TERRITORIES.map((territory) => territory.id)).size).toBe(ALL_TERRITORIES.length);
  });
});
