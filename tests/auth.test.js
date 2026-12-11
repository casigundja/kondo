import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import {
  DEMO_PASSWORD,
  hashPasswordSync,
  identifyUser,
  validateRegistrationInput,
  verifyPassword,
} from '../src/admin/auth/accounts.js';
import {
  INITIAL_CONDOMINIUMS,
  INITIAL_ORGANIZATIONS,
  INITIAL_RESIDENTS,
} from '../src/admin/data/mockTenants.js';

const ctx = {
  residents: INITIAL_RESIDENTS,
  condominiums: INITIAL_CONDOMINIUMS,
  organizations: INITIAL_ORGANIZATIONS,
};

describe('Autenticação & Identificação de Utilizadores KONDO', () => {
  it('identifica Admin, Síndico, Portaria e Morador corretamente por e-mail', () => {
    const admin = identifyUser('ADMIN@KONDO.CO.AO', ctx);
    assert.equal(admin.role, 'TENANT_ADMIN');
    assert.equal(admin.organizationName, 'Luanda Gestão Imobiliária');
    assert.ok(admin.permissions.length >= 4);

    const sindico = identifyUser('sindico@atlanticosul.co.ao', ctx);
    assert.equal(sindico.role, 'CONDO_MANAGER');
    assert.equal(sindico.condominiumName, 'Residencial Atlântico Sul');

    const morador = identifyUser('nadia.tchissola@gmail.com', ctx);
    assert.equal(morador.role, 'RESIDENT_OWNER');
    assert.equal(morador.unit, 'Bloco A • Apt 204');

    const portaria = identifyUser('portaria@atlanticosul.co.ao', ctx);
    assert.equal(portaria.role, 'STAFF_CONCIERGE');
  });

  it('identifica utilizador pelo telemóvel angolano (+244 ou 9 dígitos locais)', () => {
    const byFull = identifyUser('+244 923 712 440', ctx);
    assert.equal(byFull?.email, 'nadia.tchissola@gmail.com');

    const byLocal = identifyUser('923712440', ctx);
    assert.equal(byLocal?.email, 'nadia.tchissola@gmail.com');
  });

  it('gera hash com salt por utilizador e valida palavras-passe sem guardar texto limpo', () => {
    const h1 = hashPasswordSync('admin@kondo.co.ao', DEMO_PASSWORD);
    const h2 = hashPasswordSync('nadia.tchissola@gmail.com', DEMO_PASSWORD);

    assert.ok(h1.startsWith('kh2_'));
    assert.notEqual(h1, DEMO_PASSWORD);
    assert.notEqual(h1, h2, 'Salt por utilizador deve produzir hashes distintos para a mesma senha');

    assert.equal(verifyPassword('admin@kondo.co.ao', DEMO_PASSWORD, h1), true);
    assert.equal(verifyPassword('admin@kondo.co.ao', 'senha_errada', h1), false);
  });

  it('valida estritamente dados de primeiro acesso (e-mail, senha >= 6 e telemóvel Angola)', () => {
    assert.equal(
      validateRegistrationInput({ name: 'A', email: 'a@b.ao', unit: 'A1', password: 'secret' }).ok,
      false
    );
    assert.equal(
      validateRegistrationInput({ name: 'João Silva', email: 'email-invalido', unit: 'A1', password: 'secret' }).ok,
      false
    );
    assert.equal(
      validateRegistrationInput({ name: 'João Silva', email: 'joao@kondo.co.ao', unit: 'A1', password: '123' }).ok,
      false
    );
    assert.equal(
      validateRegistrationInput({
        name: 'João Silva',
        email: 'joao@kondo.co.ao',
        unit: 'Bloco A • Apt 102',
        phone: '1234',
        password: 'password123',
      }).ok,
      false
    );
    const valid = validateRegistrationInput({
      name: 'João Silva',
      email: 'JOAO@kondo.co.ao',
      unit: 'Bloco A • Apt 102',
      phone: '+244 923 456 789',
      password: 'password123',
    });
    assert.equal(valid.ok, true);
    assert.equal(valid.clean.email, 'joao@kondo.co.ao');
  });
});
