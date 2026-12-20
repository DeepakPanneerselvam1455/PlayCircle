import fs from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';

const ROOT = path.resolve(process.cwd(), 'apps', 'web', 'public', 'assets', 'playcircle-v2');

describe('PlayCircle-Studio v2 asset integration', () => {
  it('contains all 301 SVG files listed in manifest.json with valid SVG markup', () => {
    const manifestPath = path.join(ROOT, 'manifest.json');
    expect(fs.existsSync(manifestPath)).toBe(true);
    const manifest = JSON.parse(fs.readFileSync(manifestPath, 'utf8')) as {
      version: number;
      files: string[];
    };
    const svgEntries = manifest.files.filter((f) => f.endsWith('.svg'));
    expect(svgEntries).toHaveLength(301);

    for (const rel of svgEntries) {
      const fullPath = path.join(ROOT, rel);
      expect(fs.existsSync(fullPath), `Missing SVG: ${rel}`).toBe(true);
      const content = fs.readFileSync(fullPath, 'utf8');
      expect(content, `Invalid SVG tag in ${rel}`).toContain('<svg');
      expect(content, `Unclosed SVG tag in ${rel}`).toContain('</svg>');
    }
  });

  it('ships all 54 Classic and 68 Extreme unique card faces plus 6 dice faces', () => {
    const classicFaces = fs.readdirSync(path.join(ROOT, 'cards', 'classic', 'faces')).filter((f) => f.endsWith('.svg'));
    const extremeFaces = fs.readdirSync(path.join(ROOT, 'cards', 'extreme', 'faces')).filter((f) => f.endsWith('.svg'));
    const diceFaces = fs.readdirSync(path.join(ROOT, 'dice')).filter((f) => f.endsWith('.svg'));

    expect(classicFaces).toHaveLength(54);
    expect(extremeFaces).toHaveLength(68);
    expect(diceFaces.sort()).toEqual(['1.svg', '2.svg', '3.svg', '4.svg', '5.svg', '6.svg']);
  });
});
