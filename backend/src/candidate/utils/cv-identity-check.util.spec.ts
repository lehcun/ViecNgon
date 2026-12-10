import {
  evaluateCvIdentity,
  extractIdentityFromPdfBuffer,
  extractIdentityFromText,
  isTrustedCloudinaryUrl,
  normalizeVnPhone,
  parseStoredJson,
} from './cv-identity-check.util';

describe('cv-identity-check.util', () => {
  const sampleCvText = `
    TRAN MINH BAO
    Senior Backend Engineer
    Email: baotran.dev@gmail.com | Phone: +84 912 345 678
    Kinh nghiem lam viec tai FPT Software, VNG Corp voi NestJS, PostgreSQL, Docker.
  `;

  it('extractIdentityFromText normalizes +84 phones, lowercase email, and header preview', () => {
    const extracted = extractIdentityFromText(sampleCvText);
    expect(extracted.readable).toBe(true);
    expect(extracted.emails).toEqual(['baotran.dev@gmail.com']);
    expect(extracted.phones).toEqual(['0912345678']);
    expect(extracted.headerPreview).toContain('TRAN MINH BAO');
  });

  it('returns UNVERIFIED for scan/image PDF text (< 50 non-whitespace chars)', () => {
    const extracted = extractIdentityFromText('Short scan');
    expect(extracted.readable).toBe(false);

    const result = evaluateCvIdentity(
      extracted,
      {
        fullName: 'Nguyễn Văn An',
        email: 'an@gmail.com',
        phone: '0987654321',
      },
      'UPLOAD',
    );
    expect(result.status).toBe('UNVERIFIED');
    expect(result.mismatches).toEqual([]);
  });

  it('returns MATCH for GENERATED CV regardless of extracted text', () => {
    const extracted = extractIdentityFromText(sampleCvText);
    const result = evaluateCvIdentity(
      extracted,
      {
        fullName: 'Nguyễn Văn An',
        email: 'an@gmail.com',
        phone: '0987654321',
      },
      'GENERATED',
    );
    expect(result.status).toBe('MATCH');
    expect(result.mismatches).toEqual([]);
  });

  it('never flags MISMATCH when profile fields are empty', () => {
    const extracted = extractIdentityFromText(sampleCvText);
    const result = evaluateCvIdentity(
      extracted,
      { fullName: null, email: null, phone: null },
      'UPLOAD',
    );
    expect(result.status).toBe('MATCH');
    expect(result.mismatches).toEqual([]);
  });

  it('allows English/reordered name ("An Nguyen" vs "Nguyễn Văn An") with matching email', () => {
    const reorderedCv = `
      An Nguyen
      Fullstack Developer
      Email: nguyenan.it@gmail.com | Phone: 0901112233
      Ky nang: TypeScript, React, Next.js, NestJS, Docker, Kubernetes, CI/CD.
    `;
    const extracted = extractIdentityFromText(reorderedCv);
    const result = evaluateCvIdentity(
      extracted,
      {
        fullName: 'Nguyễn Văn An',
        email: 'nguyenan.it@gmail.com',
        phone: '0901112233',
      },
      'UPLOAD',
    );
    expect(result.status).toBe('MATCH');
    expect(result.mismatches).toEqual([]);
  });

  it('does NOT trigger MISMATCH when only 1 contact field differs and name matches', () => {
    const devCvWithPersonalEmail = `
      Nguyen Van An
      Senior Frontend Developer
      Email: an.portfolio@proton.me | Phone: 0901112233
      Kinh nghiem 5 nam phat trien web React, TypeScript, NextJS va Tailwind CSS.
    `;
    const extracted = extractIdentityFromText(devCvWithPersonalEmail);
    const result = evaluateCvIdentity(
      extracted,
      {
        fullName: 'Nguyễn Văn An',
        email: 'an.login@gmail.com',
        phone: '0901112233',
      },
      'UPLOAD',
    );
    expect(result.status).toBe('MATCH');
    expect(result.mismatches).toEqual([]);
  });

  it('flags MISMATCH when Candidate A profile submits Candidate B CV (name + email differ)', () => {
    const extracted = extractIdentityFromText(sampleCvText);
    const result = evaluateCvIdentity(
      extracted,
      {
        fullName: 'Nguyễn Văn An',
        email: 'an.nguyen@gmail.com',
        phone: null,
      },
      'UPLOAD',
    );
    expect(result.status).toBe('MISMATCH');
    expect(result.mismatches).toHaveLength(2);
    expect(result.mismatches.map((m) => m.field).sort()).toEqual([
      'email',
      'fullName',
    ]);
  });

  it('flags MISMATCH when both email and phone differ', () => {
    const sameNameCv = `
      Nguyen Van An
      Backend Engineer
      Email: candidateB@gmail.com | Phone: 0911222333
      Kinh nghiem 4 nam phat trien he thong microservice voi Java Spring Boot va Kafka.
    `;
    const extracted = extractIdentityFromText(sameNameCv);
    const result = evaluateCvIdentity(
      extracted,
      {
        fullName: 'Nguyễn Văn An',
        email: 'candidateA@gmail.com',
        phone: '0988777666',
      },
      'UPLOAD',
    );
    expect(result.status).toBe('MISMATCH');
    expect(result.mismatches.map((m) => m.field).sort()).toEqual([
      'email',
      'phone',
    ]);
  });

  it('extractIdentityFromPdfBuffer never throws on invalid/empty buffers and parseStoredJson handles bad JSON', async () => {
    const emptyRes = await extractIdentityFromPdfBuffer(Buffer.from('not-pdf'));
    expect(emptyRes.readable).toBe(false);
    expect(normalizeVnPhone('+84 912-345-678')).toBe('0912345678');
    expect(parseStoredJson('invalid-json')).toBeNull();
  });

  it('isTrustedCloudinaryUrl chỉ chấp nhận https://res.cloudinary.com và chặn URL nội bộ/lạ', () => {
    expect(
      isTrustedCloudinaryUrl(
        'https://res.cloudinary.com/demo/raw/upload/cv.pdf',
      ),
    ).toBe(true);
    expect(
      isTrustedCloudinaryUrl(
        'http://res.cloudinary.com/demo/raw/upload/cv.pdf',
      ),
    ).toBe(false);
    expect(
      isTrustedCloudinaryUrl('http://host.docker.internal:3001/health'),
    ).toBe(false);
    expect(isTrustedCloudinaryUrl('http://127.0.0.1:1433')).toBe(false);
    expect(
      isTrustedCloudinaryUrl('https://evil.com/res.cloudinary.com/cv.pdf'),
    ).toBe(false);
  });
});
