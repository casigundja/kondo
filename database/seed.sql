-- ============================================================================
-- KONDO — Seed Inicial Completo e Idempotente (Angola • Luanda • Kwanzas Kz)
-- Executar após database/schema.sql
-- ============================================================================

INSERT INTO organizations (id, slug, name, nif, city, email, phone, plan)
VALUES
  (
    '11111111-1111-4111-8111-111111111101',
    'luanda-gestao-imobiliaria',
    'Luanda Gestão Imobiliária',
    '5417208914',
    'Luanda • Belas',
    'gestao@luandagestao.co.ao',
    '+244 923 410 200',
    'KONDO Enterprise Multi-Condomínio'
  ),
  (
    '11111111-1111-4111-8111-111111111102',
    'kilamba-assessoria-condominial',
    'Kilamba Assessoria Condominial',
    '5409812340',
    'Luanda • Cidade do Kilamba',
    'operacoes@kilambaassessoria.co.ao',
    '+244 924 880 510',
    'KONDO Pro Multi-Condomínio'
  )
ON CONFLICT (slug) DO NOTHING;

INSERT INTO condominiums (
  id, organization_id, code, name, location, nif,
  total_units, occupied_units, monthly_fee_kz,
  syndic_name, syndic_phone, multicaixa_entity, modules
)
VALUES
  (
    '22222222-2222-4222-8222-222222222201',
    '11111111-1111-4111-8111-111111111101',
    'RAS-01',
    'Residencial Atlântico Sul',
    'Via S8, Luanda Sul — Angola',
    '5417209104',
    120, 113, 85000,
    'Eng.º Mateus Cassule', '+244 923 512 901', '00428',
    '{"pay":true,"access":true,"services":true,"reservations":true,"assemblies":true,"aiAssist":true}'::jsonb
  ),
  (
    '22222222-2222-4222-8222-222222222202',
    '11111111-1111-4111-8111-111111111101',
    'RMP-02',
    'Residencial Miramar Prime',
    'Rua da Embaixada, Miramar — Luanda',
    '5417209288',
    64, 60, 145000,
    'Dra. Helena Ndala', '+244 922 301 774', '00429',
    '{"pay":true,"access":true,"services":true,"reservations":true,"assemblies":false,"aiAssist":true}'::jsonb
  ),
  (
    '22222222-2222-4222-8222-222222222203',
    '11111111-1111-4111-8111-111111111101',
    'VPS-03',
    'Condomínio Vida Pacífica Sul',
    'Zango / Viana — Luanda',
    '5417209415',
    180, 162, 45000,
    'Sr. João Baptista', '+244 931 604 112', '00430',
    '{"pay":true,"access":true,"services":false,"reservations":true,"assemblies":true,"aiAssist":false}'::jsonb
  ),
  (
    '22222222-2222-4222-8222-222222222204',
    '11111111-1111-4111-8111-111111111102',
    'TKB-01',
    'Torres do Kilamba • Bloco K',
    'Quarteirão K, Cidade do Kilamba — Luanda',
    '5409812990',
    144, 136, 55000,
    'Sra. Celma Domingos', '+244 924 190 332', '00512',
    '{"pay":true,"access":true,"services":true,"reservations":true,"assemblies":true,"aiAssist":true}'::jsonb
  )
ON CONFLICT (organization_id, code) DO NOTHING;

INSERT INTO residents (
  id, organization_id, condominium_id, unit, name, resident_type,
  bi_number, phone, email, vehicle_plate, biometric_status
)
VALUES
  ('33333333-3333-4333-8333-333333333301', '11111111-1111-4111-8111-111111111101', '22222222-2222-4222-8222-222222222201', 'Bloco A • Apt 204', 'Nádia Tchissola', 'Proprietária', '004819204LA042', '+244 923 712 440', 'nadia.tchissola@gmail.com', 'LD-48-92-HB', 'Validada'),
  ('33333333-3333-4333-8333-333333333302', '11111111-1111-4111-8111-111111111101', '22222222-2222-4222-8222-222222222201', 'Bloco B • Apt 402', 'Carlos Manuel Kipungo', 'Proprietário', '003194820LA031', '+244 924 510 882', 'carlos.kipungo@sonangol.co.ao', 'LD-19-44-GX', 'Validada'),
  ('33333333-3333-4333-8333-333333333303', '11111111-1111-4111-8111-111111111101', '22222222-2222-4222-8222-222222222201', 'Bloco C • Vivenda 12', 'Patrícia Van-Dúnem', 'Inquilina', '005920118LA049', '+244 921 884 319', 'patricia.vd@unitel.co.ao', 'LD-72-11-JA', 'Pendente'),
  ('33333333-3333-4333-8333-333333333304', '11111111-1111-4111-8111-111111111101', '22222222-2222-4222-8222-222222222201', 'Bloco A • Apt 501', 'Dr. António Sebastião', 'Proprietário', '002481900LA028', '+244 923 118 905', 'antonio.sebastiao@bai.co.ao', 'LD-05-77-HE', 'Validada'),
  ('33333333-3333-4333-8333-333333333305', '11111111-1111-4111-8111-111111111101', '22222222-2222-4222-8222-222222222201', 'Bloco B • Apt 108', 'Fátima dos Santos Neto', 'Inquilina', '006110283LA045', '+244 932 440 218', 'fatima.neto@kero.co.ao', 'LD-88-30-JB', 'Validada'),
  ('33333333-3333-4333-8333-333333333306', '11111111-1111-4111-8111-111111111101', '22222222-2222-4222-8222-222222222202', 'Torre Norte • Apt 901', 'Eng.º Bernardo Lourenço', 'Proprietário', '001928374LA019', '+244 923 900 411', 'b.lourenco@miramar.co.ao', 'LD-90-14-JC', 'Validada'),
  ('33333333-3333-4333-8333-333333333307', '11111111-1111-4111-8111-111111111101', '22222222-2222-4222-8222-222222222202', 'Torre Sul • Apt 305', 'Isabel Maria Quissanga', 'Proprietária', '004221098LA038', '+244 925 314 700', 'isabel.quissanga@gmail.com', 'LD-31-65-GZ', 'Validada'),
  ('33333333-3333-4333-8333-333333333308', '11111111-1111-4111-8111-111111111101', '22222222-2222-4222-8222-222222222203', 'Bloco 4 • Apt 102', 'Domingos Kiala', 'Proprietário', '005110924LA041', '+244 934 221 098', 'domingos.kiala@gmail.com', 'LD-64-09-HA', 'Validada'),
  ('33333333-3333-4333-8333-333333333309', '11111111-1111-4111-8111-111111111102', '22222222-2222-4222-8222-222222222204', 'Edifício K14 • Apt 702', 'Emanuel Tchivinda', 'Proprietário', '004900121LA037', '+244 924 612 908', 'emanuel.tchivinda@gmail.com', 'LD-52-83-HD', 'Validada'),
  ('33333333-3333-4333-8333-333333333310', '11111111-1111-4111-8111-111111111102', '22222222-2222-4222-8222-222222222204', 'Edifício K14 • Apt 304', 'Margarida Chicoti', 'Inquilina', '005442190LA043', '+244 922 778 415', 'margarida.chicoti@gmail.com', 'LD-27-19-GY', 'Pendente')
ON CONFLICT (condominium_id, email) DO NOTHING;

INSERT INTO invoices (
  id, organization_id, condominium_id, resident_id, unit, resident_name,
  description, amount_kz, due_date, paid_at, status, payment_method, multicaixa_entity, multicaixa_reference
)
VALUES
  ('66666666-6666-4666-8666-666666666601', '11111111-1111-4111-8111-111111111101', '22222222-2222-4222-8222-222222222201', '33333333-3333-4333-8333-333333333301', 'Bloco A • Apt 204', 'Nádia Tchissola', 'Quota Ordinária • Dezembro 2026', 85000, '2026-12-10', '2026-12-06', 'Pago', 'Multicaixa Express', '00428', '842 910 301'),
  ('66666666-6666-4666-8666-666666666602', '11111111-1111-4111-8111-111111111101', '22222222-2222-4222-8222-222222222201', '33333333-3333-4333-8333-333333333301', 'Bloco A • Apt 204', 'Nádia Tchissola', 'Quota Ordinária • Janeiro 2027', 85000, '2027-01-10', NULL, 'Pendente', 'Referência Multicaixa', '00428', '842 910 306'),
  ('66666666-6666-4666-8666-666666666603', '11111111-1111-4111-8111-111111111101', '22222222-2222-4222-8222-222222222201', '33333333-3333-4333-8333-333333333302', 'Bloco B • Apt 402', 'Carlos Manuel Kipungo', 'Quota Ordinária + Fundo Gerador', 105000, '2026-12-10', '2026-12-08', 'Pago', 'Multicaixa Express', '00428', '842 910 302'),
  ('66666666-6666-4666-8666-666666666604', '11111111-1111-4111-8111-111111111101', '22222222-2222-4222-8222-222222222201', '33333333-3333-4333-8333-333333333303', 'Bloco C • Vivenda 12', 'Patrícia Van-Dúnem', 'Quota Ordinária • Dezembro 2026', 85000, '2026-12-05', NULL, 'Em atraso', 'Referência Multicaixa', '00428', '842 910 303'),
  ('66666666-6666-4666-8666-666666666605', '11111111-1111-4111-8111-111111111101', '22222222-2222-4222-8222-222222222201', '33333333-3333-4333-8333-333333333304', 'Bloco A • Apt 501', 'Dr. António Sebastião', 'Quota Ordinária • Dezembro 2026', 85000, '2026-12-10', '2026-12-09', 'Pago', 'BAI Directo', '00428', '842 910 304'),
  ('66666666-6666-4666-8666-666666666606', '11111111-1111-4111-8111-111111111101', '22222222-2222-4222-8222-222222222201', '33333333-3333-4333-8333-333333333305', 'Bloco B • Apt 108', 'Fátima dos Santos Neto', 'Quota Ordinária • Dezembro 2026', 85000, '2026-12-18', NULL, 'Pendente', 'Referência Multicaixa', '00428', '842 910 305'),
  ('66666666-6666-4666-8666-666666666607', '11111111-1111-4111-8111-111111111101', '22222222-2222-4222-8222-222222222202', '33333333-3333-4333-8333-333333333306', 'Torre Norte • Apt 901', 'Eng.º Bernardo Lourenço', 'Quota Mensal Premium • Dezembro 2026', 145000, '2026-12-10', '2026-12-07', 'Pago', 'Multicaixa Express', '00429', '910 442 101'),
  ('66666666-6666-4666-8666-666666666608', '11111111-1111-4111-8111-111111111101', '22222222-2222-4222-8222-222222222202', '33333333-3333-4333-8333-333333333307', 'Torre Sul • Apt 305', 'Isabel Maria Quissanga', 'Quota Mensal Premium • Dezembro 2026', 145000, '2026-12-05', NULL, 'Em atraso', 'Referência Multicaixa', '00429', '910 442 102'),
  ('66666666-6666-4666-8666-666666666609', '11111111-1111-4111-8111-111111111101', '22222222-2222-4222-8222-222222222203', '33333333-3333-4333-8333-333333333308', 'Bloco 4 • Apt 102', 'Domingos Kiala', 'Quota Mensal • Dezembro 2026', 45000, '2026-12-10', '2026-12-09', 'Pago', 'Multicaixa Express', '00430', '712 308 101'),
  ('66666666-6666-4666-8666-666666666610', '11111111-1111-4111-8111-111111111102', '22222222-2222-4222-8222-222222222204', '33333333-3333-4333-8333-333333333309', 'Edifício K14 • Apt 702', 'Emanuel Tchivinda', 'Quota Mensal • Dezembro 2026', 55000, '2026-12-10', '2026-12-08', 'Pago', 'Multicaixa Express', '00512', '601 229 401'),
  ('66666666-6666-4666-8666-666666666611', '11111111-1111-4111-8111-111111111102', '22222222-2222-4222-8222-222222222204', '33333333-3333-4333-8333-333333333310', 'Edifício K14 • Apt 304', 'Margarida Chicoti', 'Quota Mensal • Dezembro 2026', 55000, '2026-12-04', NULL, 'Em atraso', 'Referência Multicaixa', '00512', '601 229 402'),
  ('66666666-6666-4666-8666-666666666612', '11111111-1111-4111-8111-111111111101', '22222222-2222-4222-8222-222222222201', '33333333-3333-4333-8333-333333333301', 'Bloco A • Apt 204', 'Nádia Tchissola', 'Quota Ordinária • Novembro 2026', 85000, '2026-11-10', '2026-11-08', 'Pago', 'Multicaixa Express', '00428', '842 910 201'),
  ('66666666-6666-4666-8666-666666666613', '11111111-1111-4111-8111-111111111101', '22222222-2222-4222-8222-222222222201', '33333333-3333-4333-8333-333333333302', 'Bloco B • Apt 402', 'Carlos Manuel Kipungo', 'Quota Ordinária • Novembro 2026', 105000, '2026-11-10', '2026-11-09', 'Pago', 'Multicaixa Express', '00428', '842 910 202'),
  ('66666666-6666-4666-8666-666666666614', '11111111-1111-4111-8111-111111111101', '22222222-2222-4222-8222-222222222201', '33333333-3333-4333-8333-333333333301', 'Bloco A • Apt 204', 'Nádia Tchissola', 'Quota Ordinária • Outubro 2026', 85000, '2026-10-10', '2026-10-07', 'Pago', 'Multicaixa Express', '00428', '842 910 101'),
  ('66666666-6666-4666-8666-666666666615', '11111111-1111-4111-8111-111111111101', '22222222-2222-4222-8222-222222222201', '33333333-3333-4333-8333-333333333304', 'Bloco A • Apt 501', 'Dr. António Sebastião', 'Quota Ordinária • Outubro 2026', 85000, '2026-10-10', '2026-10-09', 'Pago', 'BAI Directo', '00428', '842 910 102'),
  ('66666666-6666-4666-8666-666666666616', '11111111-1111-4111-8111-111111111101', '22222222-2222-4222-8222-222222222201', '33333333-3333-4333-8333-333333333301', 'Bloco A • Apt 204', 'Nádia Tchissola', 'Quota Ordinária • Setembro 2026', 85000, '2026-09-10', '2026-09-06', 'Pago', 'Multicaixa Express', '00428', '842 910 001'),
  ('66666666-6666-4666-8666-666666666617', '11111111-1111-4111-8111-111111111101', '22222222-2222-4222-8222-222222222201', '33333333-3333-4333-8333-333333333303', 'Bloco C • Vivenda 12', 'Patrícia Van-Dúnem', 'Quota Ordinária • Setembro 2026', 85000, '2026-09-10', '2026-09-12', 'Pago', 'Multicaixa Express', '00428', '842 910 002')
ON CONFLICT (condominium_id, multicaixa_reference) DO NOTHING;

INSERT INTO access_logs (
  id, organization_id, condominium_id, resident_id, visitor_name, document_bi,
  access_type, unit, authorized_by, gate, qr_code, time_label, status
)
VALUES
  ('77777777-7777-4777-8777-777777777701', '11111111-1111-4111-8111-111111111101', '22222222-2222-4222-8222-222222222201', NULL, 'Eng.º Pedro Mussunda', '003812944LA035', 'Prestador', 'Casa das Máquinas • Gerador 1', 'Eng.º Mateus Cassule', 'Portaria Principal (Facial)', 'KND-RAS-9841', '09:14', 'No condomínio'),
  ('77777777-7777-4777-8777-777777777702', '11111111-1111-4111-8111-111111111101', '22222222-2222-4222-8222-222222222201', '33333333-3333-4333-8333-333333333301', 'Joana Luvumbo', '006429103LA048', 'Visitante', 'Bloco A • Apt 204', 'Nádia Tchissola', 'Portaria Pedonal (QR)', 'KND-RAS-4420', '11:30', 'Autorizado'),
  ('77777777-7777-4777-8777-777777777703', '11111111-1111-4111-8111-111111111101', '22222222-2222-4222-8222-222222222201', '33333333-3333-4333-8333-333333333302', 'Tupuca Express • Estafeta #412', '007190221LA051', 'Entrega', 'Bloco B • Apt 402', 'Carlos Manuel Kipungo', 'Guarita Entregas', 'KND-RAS-7718', '12:45', 'Saída registada'),
  ('77777777-7777-4777-8777-777777777704', '11111111-1111-4111-8111-111111111101', '22222222-2222-4222-8222-222222222202', '33333333-3333-4333-8333-333333333306', 'Técnico ZAP Fibra', '004519822LA033', 'Prestador', 'Torre Norte • Apt 901', 'Eng.º Bernardo Lourenço', 'Portaria Garagem', 'KND-RMP-3302', '10:05', 'No condomínio'),
  ('77777777-7777-4777-8777-777777777705', '11111111-1111-4111-8111-111111111102', '22222222-2222-4222-8222-222222222204', '33333333-3333-4333-8333-333333333309', 'Sérgio Benguela', '005201948LA040', 'Visitante', 'Edifício K14 • Apt 702', 'Emanuel Tchivinda', 'Portaria Bloco K', 'KND-TKB-8190', '13:10', 'Autorizado')
ON CONFLICT (qr_code) DO NOTHING;

INSERT INTO reservations (
  id, organization_id, condominium_id, resident_id, area, unit, resident_name,
  reservation_date, time_slot, fee_kz, status
)
VALUES
  ('88888888-8888-4888-8888-888888888801', '11111111-1111-4111-8111-111111111101', '22222222-2222-4222-8222-222222222201', '33333333-3333-4333-8333-333333333301', 'Salão de Festas Principal', 'Bloco A • Apt 204', 'Nádia Tchissola', '2026-12-19', '14:00 – 22:00', 35000, 'Confirmada'),
  ('88888888-8888-4888-8888-888888888802', '11111111-1111-4111-8111-111111111101', '22222222-2222-4222-8222-222222222201', '33333333-3333-4333-8333-333333333302', 'Churrasqueira da Piscina', 'Bloco B • Apt 402', 'Carlos Manuel Kipungo', '2026-12-20', '11:00 – 18:00', 15000, 'Pendente'),
  ('88888888-8888-4888-8888-888888888803', '11111111-1111-4111-8111-111111111101', '22222222-2222-4222-8222-222222222201', '33333333-3333-4333-8333-333333333304', 'Campo Polidesportivo', 'Bloco A • Apt 501', 'Dr. António Sebastião', '2026-12-14', '17:00 – 19:00', 0, 'Confirmada'),
  ('88888888-8888-4888-8888-888888888804', '11111111-1111-4111-8111-111111111101', '22222222-2222-4222-8222-222222222202', '33333333-3333-4333-8333-333333333306', 'Lounge Rooftop Miramar', 'Torre Norte • Apt 901', 'Eng.º Bernardo Lourenço', '2026-12-21', '18:00 – 23:00', 50000, 'Pendente'),
  ('88888888-8888-4888-8888-888888888805', '11111111-1111-4111-8111-111111111102', '22222222-2222-4222-8222-222222222204', '33333333-3333-4333-8333-333333333309', 'Sala Multiusos Bloco K', 'Edifício K14 • Apt 702', 'Emanuel Tchivinda', '2026-12-22', '15:00 – 21:00', 20000, 'Confirmada')
ON CONFLICT (id) DO NOTHING;

INSERT INTO tickets (
  id, organization_id, condominium_id, resident_id, title, category, location, priority, assignee, status
)
VALUES
  ('99999999-9999-4999-8999-999999999901', '11111111-1111-4111-8111-111111111101', '22222222-2222-4222-8222-222222222201', NULL, 'Manutenção preventiva do Gerador 250 kVA', 'Energia & Geradores', 'Casa das Máquinas • Bloco A', 'Alta', 'AngoPower Geradores', 'Em andamento'),
  ('99999999-9999-4999-8999-999999999902', '11111111-1111-4111-8111-111111111101', '22222222-2222-4222-8222-222222222201', NULL, 'Substituição de sensor da cancela de saída', 'KONDO Access', 'Portaria Sul', 'Média', 'Equipa Técnica Interna', 'Aberta'),
  ('99999999-9999-4999-8999-999999999903', '11111111-1111-4111-8111-111111111101', '22222222-2222-4222-8222-222222222201', NULL, 'Limpeza do reservatório principal de água (EPAL)', 'Hidráulica', 'Cisterna Central', 'Baixa', 'ÁguaLimpa Luanda', 'Concluída'),
  ('99999999-9999-4999-8999-999999999904', '11111111-1111-4111-8111-111111111101', '22222222-2222-4222-8222-222222222202', NULL, 'Calibração do elevador panorâmico Torre Sul', 'Elevadores', 'Torre Sul', 'Alta', 'Otis Angola', 'Em andamento'),
  ('99999999-9999-4999-8999-999999999905', '11111111-1111-4111-8111-111111111102', '22222222-2222-4222-8222-222222222204', NULL, 'Reparação da iluminação LED no parqueamento', 'Elétrica', 'Cave 1 • Edifício K14', 'Média', 'Equipa Manutenção K', 'Aberta')
ON CONFLICT (id) DO NOTHING;

INSERT INTO announcements (
  id, organization_id, condominium_id, title, channel, audience, body, read_rate
)
VALUES
  ('aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaa01', '11111111-1111-4111-8111-111111111101', '22222222-2222-4222-8222-222222222201', 'Assembleia Geral Ordinária • Orçamento 2027', 'KONDO Morador + WhatsApp', 'Todos os proprietários', 'Convocamos todos os condóminos para votação digital do orçamento 2027 e plano de manutenção preventiva dos geradores diretamente no app KONDO Morador.', 88),
  ('aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaa02', '11111111-1111-4111-8111-111111111101', '22222222-2222-4222-8222-222222222201', 'Teste programado dos geradores no sábado (09h–10h)', 'Push KONDO Morador', 'Todos os moradores', 'Realizaremos teste de comutação automática de carga durante 20 minutos. Elevadores e portaria permanecerão 100% operacionais.', 94),
  ('aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaa03', '11111111-1111-4111-8111-111111111102', '22222222-2222-4222-8222-222222222204', 'Nova referência Multicaixa Express disponível no app', 'KONDO Pay + Push', 'Todos os moradores', 'As quotas de Dezembro já estão disponíveis com reconciliação automática via KONDO Pay.', 91)
ON CONFLICT (id) DO NOTHING;

INSERT INTO service_providers (id, name, category, city, rating, response_sla, price_hint, verified, phone)
VALUES
  ('44444444-4444-4444-8444-444444444401', 'AngoPower Geradores', 'Energia & Geradores', 'Luanda Sul • Angola', 4.9, '2 horas', 'A partir de 95.000 Kz/visita', true, '+244 923 800 110'),
  ('44444444-4444-4444-8444-444444444402', 'KlimaTech Luanda', 'Climatização & AVAC', 'Benfica • Luanda', 4.8, '4 horas', 'A partir de 35.000 Kz', true, '+244 924 115 900'),
  ('44444444-4444-4444-8444-444444444403', 'SegurAccess Angola', 'Biometria & Cancelas', 'Maianga • Luanda', 4.9, '3 horas', 'Sob orçamento', true, '+244 922 650 320'),
  ('44444444-4444-4444-8444-444444444404', 'BrilhoTotal Predial', 'Limpeza & Jardins', 'Luanda Sul • Angola', 4.7, '24 horas', 'Planos mensais em Kz', true, '+244 931 210 445'),
  ('44444444-4444-4444-8444-444444444405', 'ZAP Fibra Empresas', 'Internet & Portaria Cloud', 'Luanda', 4.8, '6 horas', 'Link dedicado condominial', true, '+244 923 000 900'),
  ('44444444-4444-4444-8444-444444444406', 'ÁguaLimpa Cisternas', 'Hidráulica & Bombas', 'Viana • Luanda', 4.8, '12 horas', 'A partir de 65.000 Kz', true, '+244 925 480 712')
ON CONFLICT (id) DO NOTHING;
