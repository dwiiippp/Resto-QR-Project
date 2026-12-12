import { describe, it, expect } from '@jest/globals';
import fs from 'fs';
import path from 'path';

describe('Next.js Project Setup', () => {
  it('project scaffolds successfully with required files', () => {
    const files = ['package.json', 'next.config.js', 'tailwind.config.js'];
    files.forEach(file => {
      const filePath = path.resolve(process.cwd(), file);
      expect(fs.existsSync(filePath)).toBe(true);
    });
  });
});
