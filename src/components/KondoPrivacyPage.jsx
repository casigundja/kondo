import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowDown,
  ArrowLeft,
  ArrowRight,
  ChevronDown,
  ChevronRight,
  FileText,
  Menu,
  Printer,
  Search,
  Send,
  ShieldCheck,
  X,
} from 'lucide-react';
import { BrandWordmark } from './BrandAssets';
import {
  KONDO_ALL_PRIVACY_DOCS,
  KONDO_PRIVACY_CATEGORIES,
} from '../data/privacyDocuments';
import '../styles/kondo-privacy.css';

export function KondoPrivacyPage({ initialDocId = null, onNavigateSite, onOpenLogin }) {
  const [scrolled, setScrolled] = useState(false);
  const [scrollProgress, setScrollProgress] = useState(0);
  const [searchQuery, setSearchQuery] = useState('');
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [openAcc, setOpenAcc] = useState('privacidade');
  const [activeDoc, setActiveDoc] = useState(() =>
    initialDocId ? KONDO_ALL_PRIVACY_DOCS.find((d) => d.id === initialDocId) || null : null
  );
  const [reportOpen, setReportOpen] = useState(false);
  const [reportForm, setReportForm] = useState({
    name: '',
    email: '',
    phone: '',
    subject: 'Exercício de direitos (Lei n.º 22/11)',
    message: '',
  });
  const [reportStatus, setReportStatus] = useState({ sending: false, sent: false, err: '' });

  const [mosaicVisible, setMosaicVisible] = useState(
    () => typeof IntersectionObserver === 'undefined'
  );
  const [visibleCats, setVisibleCats] = useState(() => {
    if (typeof IntersectionObserver !== 'undefined') return {};
    const all = {};
    KONDO_PRIVACY_CATEGORIES.forEach((c) => {
      all[c.id] = true;
    });
    return all;
  });
  const mosaicRef = useRef(null);
  const catRefs = useRef({});
  const searchInputRef = useRef(null);

  // Smooth scroll progress & fixed header elevation on scroll
  useEffect(() => {
    window.scrollTo(0, 0);
    const onScroll = () => {
      const y = window.scrollY || 0;
      setScrolled(y > 12);
      const maxScroll = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
      setScrollProgress(Math.min(1, Math.max(0, y / maxScroll)));
    };
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  // Scroll-triggered IntersectionObserver for Pillar Mosaic & Category Rows
  useEffect(() => {
    if (typeof IntersectionObserver === 'undefined') return undefined;

    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (!entry.isIntersecting) return;
          const key = entry.target.getAttribute('data-reveal');
          if (key === 'mosaic') {
            setMosaicVisible(true);
          } else if (key) {
            setVisibleCats((cur) => (cur[key] ? cur : { ...cur, [key]: true }));
          }
          observer.unobserve(entry.target);
        });
      },
      { threshold: 0.14, rootMargin: '0px 0px -40px 0px' }
    );

    if (mosaicRef.current) observer.observe(mosaicRef.current);
    Object.values(catRefs.current).forEach((el) => {
      if (el) observer.observe(el);
    });

    return () => observer.disconnect();
  }, []);

  // Escape closes modals / drawer
  useEffect(() => {
    const onKey = (e) => {
      if (e.key !== 'Escape') return;
      if (activeDoc) setActiveDoc(null);
      else if (reportOpen) setReportOpen(false);
      else if (drawerOpen) setDrawerOpen(false);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [activeDoc, reportOpen, drawerOpen]);

  const filteredCategories = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return KONDO_PRIVACY_CATEGORIES;
    return KONDO_PRIVACY_CATEGORIES.map((cat) => ({
      ...cat,
      documents: cat.documents.filter(
        (d) =>
          d.title.toLowerCase().includes(q) ||
          d.summary.toLowerCase().includes(q) ||
          cat.title.toLowerCase().includes(q)
      ),
    })).filter((cat) => cat.documents.length > 0);
  }, [searchQuery]);

  const scrollToExplore = (e) => {
    if (e && e.preventDefault) e.preventDefault();
    const el = document.getElementById('explorar');
    if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  const focusSearch = () => {
    const el = document.getElementById('explorar');
    if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    setTimeout(() => searchInputRef.current?.focus(), 320);
  };

  const openDocById = (id) => {
    const found = KONDO_ALL_PRIVACY_DOCS.find((d) => d.id === id);
    if (found) {
      setActiveDoc(found);
      setDrawerOpen(false);
    }
  };

  const handlePrintDoc = () => {
    if (!activeDoc) return;
    window.print();
  };

  const handleReportSubmit = async (e) => {
    e.preventDefault();
    if (reportStatus.sending) return;
    if (!reportForm.name.trim() || !reportForm.email.includes('@') || !reportForm.message.trim()) {
      setReportStatus({
        sending: false,
        sent: false,
        err: 'Preencha nome, e-mail válido e a descrição do pedido ou reporte.',
      });
      return;
    }
    setReportStatus({ sending: true, sent: false, err: '' });
    try {
      const res = await fetch('/api/kondo/public/leads', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: reportForm.name.trim(),
          email: reportForm.email.trim(),
          phone: reportForm.phone.trim() || '+244 900 000 000',
          roleTitle: `${reportForm.subject}: ${reportForm.message.trim().slice(0, 60)}`,
          source: 'privacy_channel',
        }),
      });
      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        setReportStatus({
          sending: false,
          sent: false,
          err: data?.error || 'Não foi possível enviar agora. Use privacidade@kondo.co.ao.',
        });
        return;
      }
      setReportStatus({ sending: false, sent: true, err: '' });
    } catch {
      setReportStatus({
        sending: false,
        sent: false,
        err: 'Sem ligação ao servidor. Pode enviar diretamente para privacidade@kondo.co.ao.',
      });
    }
  };

  return (
    <div className="kp-page">
      {/* 1. Fixed Header */}
      <header className={`kp-header${scrolled ? ' scrolled' : ''}`}>
        <div className="kp-header-inner">
          <button
            type="button"
            className="kp-brand-btn"
            onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
            aria-label="KONDO Transparência — Topo"
          >
            <BrandWordmark color="#142B4A" height={26} />
            <span className="kp-brand-sep" aria-hidden="true" />
            <span className="kp-brand-tag">Transparência</span>
          </button>

          <nav className="kp-nav" aria-label="Navegação Transparência">
            <a href="#explorar" onClick={scrollToExplore}>
              Explore os documentos
            </a>
            <button
              type="button"
              onClick={() => {
                setReportStatus({ sending: false, sent: false, err: '' });
                setReportOpen(true);
              }}
            >
              Canal de denúncia
            </button>
            <button type="button" onClick={onOpenLogin}>
              Entrar na KONDO
            </button>
          </nav>

          <div className="kp-header-actions">
            <button
              type="button"
              className="kp-icon-btn"
              onClick={focusSearch}
              aria-label="Pesquisar documentos"
              title="Pesquisar documentos"
            >
              <Search size={16} />
            </button>
            <button
              type="button"
              className="kp-back-btn"
              onClick={onNavigateSite}
              title="Voltar ao site institucional KONDO"
            >
              <ArrowLeft size={14} />
              <span>Voltar ao site</span>
            </button>
            <button
              type="button"
              className="kp-icon-btn kp-menu-btn"
              onClick={() => setDrawerOpen(true)}
              aria-label="Abrir índice de documentos"
            >
              <Menu size={18} />
            </button>
          </div>
        </div>
      </header>

      {/* Scroll Reading Progress Bar */}
      <div
        className="kp-scroll-progress"
        style={{ transform: `scaleX(${scrollProgress})` }}
        aria-hidden="true"
      />

      {/* 2. Hero Section */}
      <section className="kp-hero-wrap">
        <div className="kp-container">
          <div className="kp-hero">
            <div className="kp-hero-copy">
              <p className="kp-eyebrow">Além do cumprimento das leis</p>
              <h1 className="kp-hero-title">
                Estamos comprometidos com o princípio da{' '}
                <span className="kp-highlight" data-text-effect="transparência">
                  transparência
                </span>
              </h1>
              <p className="kp-hero-sub">
                <strong>Levamos a sua privacidade a sério</strong> — por isso disponibilizamos
                políticas, termos e controlos atualizados para acesso livre de administradoras,
                síndicos e moradores em Angola.
              </p>
            </div>

            <div className="kp-hero-media">
              <div className="kp-explore-wrap">
                <a
                  href="#explorar"
                  className="kp-explore-btn"
                  onClick={scrollToExplore}
                  title="Explorar documentos de transparência"
                >
                  <span>Explore</span>
                  <ArrowDown size={15} />
                </a>
              </div>

              <div className="kp-hero-photo-frame">
                <img
                  src="/assets/administradora-gestao.jpg"
                  alt="Equipa de gestão condominial utilizando a plataforma KONDO"
                />
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 3. Section 2 — Pillar Mosaic (Scroll-triggered scale) + Commitment */}
      <section className="kp-commitment">
        <div className="kp-container">
          <div className="kp-commitment-grid">
            <div
              ref={mosaicRef}
              data-reveal="mosaic"
              className={`kp-mosaic${mosaicVisible ? ' visible' : ''}`}
            >
              <div className="kp-tile kp-tile-navy" style={{ '--tile-delay': '0ms' }}>
                <span>Compliance</span>
                <span className="kp-tile-sub">Ética, RBAC e auditoria</span>
              </div>
              <div className="kp-tile kp-tile-photo" style={{ '--tile-delay': '90ms' }}>
                <img src="/assets/perfis-administradora.jpg" alt="Gestão transparente de condomínios" />
              </div>
              <div className="kp-tile kp-tile-mint" style={{ '--tile-delay': '180ms' }}>
                <span>Termos de uso</span>
                <span className="kp-tile-sub">Admin, Pay, Access e Services</span>
              </div>
              <div className="kp-tile kp-tile-teal" style={{ '--tile-delay': '270ms' }}>
                <span>Privacidade &amp; Políticas</span>
                <span className="kp-tile-sub">Lei n.º 22/11 (Angola — APD)</span>
              </div>
              <div className="kp-tile kp-tile-photo" style={{ '--tile-delay': '360ms' }}>
                <img src="/assets/eco-access.jpg" alt="Segurança e controlo de acesso KONDO" />
              </div>
              <div className="kp-tile kp-tile-light" style={{ '--tile-delay': '450ms' }}>
                <span>Segurança</span>
                <span className="kp-tile-sub">Isolamento multi-condomínio</span>
              </div>
            </div>

            <div className="kp-commitment-copy">
              <h2>Cuidar da privacidade de dados pessoais vai além do cumprimento de leis</h2>
              <p>
                Na <strong>KONDO</strong>, escalamos a transformação da gestão condominial em
                Angola oferecendo uma plataforma segura, auditável e simples de operar para
                administradoras, síndicos, portarias e moradores.
              </p>
              <p>
                Por esse motivo, assumimos o compromisso permanente de cumprir a{' '}
                <strong>Lei n.º 22/11 de Proteção de Dados Pessoais</strong> e proteger os dados
                financeiros, biométricos e residenciais com isolamento total. Por isso criámos o{' '}
                <strong>KONDO Transparência</strong>.
              </p>
              <a href="#explorar" onClick={scrollToExplore} className="kp-inline-cta">
                <span>Explore os nossos documentos</span>
                <ArrowRight size={17} />
              </a>
            </div>
          </div>
        </div>
      </section>

      {/* 4. Section 3 — #explorar Document Explorer */}
      <section id="explorar" className="kp-explore-section">
        <div className="kp-container">
          <header className="kp-section-head">
            <h2>Navegue pelos documentos disponíveis</h2>
            <label className="kp-filter-pill" aria-label="Filtrar documentos de privacidade">
              <Search size={15} color="#637792" />
              <input
                ref={searchInputRef}
                type="search"
                placeholder="Pesquisar política, termo, segurança..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
              />
            </label>
          </header>

          {filteredCategories.map((cat) => (
            <article
              key={cat.id}
              ref={(el) => {
                catRefs.current[cat.id] = el;
              }}
              data-reveal={cat.id}
              className={`kp-cat-row${visibleCats[cat.id] || searchQuery ? ' visible' : ''}`}
            >
              <div className="kp-cat-info">
                <h3>{cat.title}</h3>
                <p>{cat.description}</p>
              </div>
              <div className="kp-doc-grid">
                {cat.documents.map((doc) => (
                  <button
                    key={doc.id}
                    type="button"
                    className="kp-doc-card"
                    onClick={() =>
                      setActiveDoc({ ...doc, categoryId: cat.id, categoryTitle: cat.title })
                    }
                  >
                    <span className="kp-doc-icon" aria-hidden="true">
                      <FileText size={17} />
                    </span>
                    <span>
                      <span className="kp-doc-title">{doc.title}</span>
                      <span className="kp-doc-meta">Atualizado em {doc.updatedAt}</span>
                    </span>
                  </button>
                ))}
              </div>
            </article>
          ))}

          {filteredCategories.length === 0 && (
            <div style={{ padding: '48px 0', textAlign: 'center', color: '#536379' }}>
              Nenhum documento encontrado para <strong>“{searchQuery}”</strong>.
            </div>
          )}
        </div>
      </section>

      {/* 5. Two-band Footer (DPO Notice + Copyright & Legal Links) */}
      <footer className="kp-footer">
        <div className="kp-footer-dpo">
          <div className="kp-container">
            Com o objetivo de designar um ponto de contacto para o exercício dos direitos dos
            titulares e para o cumprimento das normas da{' '}
            <strong>Agência de Proteção de Dados (APD — Angola)</strong>, a{' '}
            <strong>KONDO — Gestão Inteligente de Comunidades</strong> informa que a sua equipa de{' '}
            <strong>Encarregado pelo Tratamento de Dados Pessoais (DPO)</strong> está disponível
            pelo e-mail{' '}
            <a href="mailto:privacidade@kondo.co.ao">privacidade@kondo.co.ao</a>.
          </div>
        </div>

        <div className="kp-footer-bottom">
          <div className="kp-container">
            <div className="kp-footer-bottom-inner">
              <p className="kp-footer-copy">
                Copyright © 2026 KONDO — Gestão Inteligente de Comunidades • Luanda, Angola. Todos
                os direitos reservados. NIF n.º 5417208914.
              </p>
              <nav aria-label="Links legais KONDO">
                <ul className="kp-footer-links">
                  <li>
                    <button type="button" onClick={() => openDocById('politica-privacidade')}>
                      Política de privacidade
                    </button>
                  </li>
                  <li>
                    <button type="button" onClick={() => openDocById('termos-servico')}>
                      Termos de serviço
                    </button>
                  </li>
                  <li>
                    <button type="button" onClick={() => openDocById('codigo-conduta')}>
                      Código de conduta
                    </button>
                  </li>
                  <li>
                    <button
                      type="button"
                      onClick={() => {
                        setReportStatus({ sending: false, sent: false, err: '' });
                        setReportOpen(true);
                      }}
                    >
                      Canal de denúncia
                    </button>
                  </li>
                </ul>
              </nav>
            </div>
          </div>
        </div>
      </footer>

      {/* Mobile / Quick Index Drawer (Accordion Categories) */}
      {drawerOpen && (
        <div className="kp-drawer-mask" onClick={() => setDrawerOpen(false)}>
          <aside
            className="kp-drawer"
            onClick={(e) => e.stopPropagation()}
            aria-label="Índice de documentos KONDO"
          >
            <div className="kp-drawer-head">
              <strong style={{ color: '#142B4A', fontSize: '14px' }}>Documentos KONDO</strong>
              <button
                type="button"
                className="kp-icon-btn"
                onClick={() => setDrawerOpen(false)}
                aria-label="Fechar menu"
              >
                <X size={16} />
              </button>
            </div>
            <div className="kp-drawer-body">
              {KONDO_PRIVACY_CATEGORIES.map((cat) => {
                const isOpen = openAcc === cat.id;
                return (
                  <div key={cat.id} className="kp-acc-group">
                    <button
                      type="button"
                      className="kp-acc-trigger"
                      onClick={() => setOpenAcc(isOpen ? '' : cat.id)}
                      aria-expanded={isOpen}
                    >
                      <span>{cat.title}</span>
                      {isOpen ? <ChevronDown size={15} /> : <ChevronRight size={15} />}
                    </button>
                    {isOpen && (
                      <div className="kp-acc-list">
                        {cat.documents.map((doc) => (
                          <button
                            key={doc.id}
                            type="button"
                            className="kp-acc-item"
                            onClick={() => openDocById(doc.id)}
                          >
                            {doc.title}
                          </button>
                        ))}
                      </div>
                    )}
                  </div>
                );
              })}
              <div style={{ marginTop: '16px', display: 'flex', flexDirection: 'column', gap: '8px' }}>
                <button
                  type="button"
                  className="kp-btn-primary"
                  style={{ width: '100%', justifyContent: 'center' }}
                  onClick={() => {
                    setDrawerOpen(false);
                    setReportStatus({ sending: false, sent: false, err: '' });
                    setReportOpen(true);
                  }}
                >
                  <ShieldCheck size={15} />
                  Canal de denúncia &amp; DPO
                </button>
              </div>
            </div>
          </aside>
        </div>
      )}

      {/* Full Document Reader Modal */}
      {activeDoc && (
        <div className="kp-modal-mask" onClick={() => setActiveDoc(null)}>
          <div
            className="kp-modal"
            role="dialog"
            aria-modal="true"
            aria-label={activeDoc.title}
            onClick={(e) => e.stopPropagation()}
          >
            <div className="kp-modal-head">
              <div>
                <span className="kp-brand-tag">
                  {activeDoc.categoryTitle} • {activeDoc.updatedAt}
                </span>
                <h2>{activeDoc.title}</h2>
              </div>
              <button
                type="button"
                className="kp-icon-btn"
                onClick={() => setActiveDoc(null)}
                aria-label="Fechar documento"
              >
                <X size={17} />
              </button>
            </div>

            <div className="kp-modal-body">
              <div className="kp-doc-summary">{activeDoc.summary}</div>
              {activeDoc.sections.map((sec) => (
                <section key={sec.heading} className="kp-doc-sec">
                  <h4>{sec.heading}</h4>
                  <p>{sec.body}</p>
                </section>
              ))}
            </div>

            <div className="kp-modal-foot">
              <span style={{ fontSize: '12px', color: '#536379' }}>
                Dúvidas? Contacte <strong>privacidade@kondo.co.ao</strong>
              </span>
              <div style={{ display: 'flex', gap: '8px' }}>
                <button type="button" className="kp-back-btn" onClick={handlePrintDoc}>
                  <Printer size={14} />
                  <span>Imprimir / PDF</span>
                </button>
                <button
                  type="button"
                  className="kp-btn-primary"
                  onClick={() => setActiveDoc(null)}
                >
                  Fechar
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Confidential Reporting / Privacy Rights Modal */}
      {reportOpen && (
        <div className="kp-modal-mask" onClick={() => setReportOpen(false)}>
          <div
            className="kp-modal"
            style={{ maxWidth: '540px' }}
            role="dialog"
            aria-modal="true"
            aria-label="Canal de Denúncia e Privacidade KONDO"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="kp-modal-head">
              <div>
                <span className="kp-brand-tag">Canal Confidencial • DPO KONDO</span>
                <h2>Canal de Denúncia &amp; Direitos de Dados</h2>
              </div>
              <button
                type="button"
                className="kp-icon-btn"
                onClick={() => setReportOpen(false)}
                aria-label="Fechar canal"
              >
                <X size={17} />
              </button>
            </div>

            <div className="kp-modal-body">
              {reportStatus.sent ? (
                <div className="kp-doc-summary">
                  <strong>Registo recebido com confidencialidade.</strong> A equipa de Privacidade
                  e Compliance da KONDO analisará o seu pedido e responderá para{' '}
                  <strong>{reportForm.email}</strong> em até 48 horas úteis.
                </div>
              ) : (
                <form id="kp-report-form" onSubmit={handleReportSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
                  <div className="kp-field">
                    <label htmlFor="kp-r-sub">Tipo de pedido</label>
                    <select
                      id="kp-r-sub"
                      value={reportForm.subject}
                      onChange={(e) => setReportForm((cur) => ({ ...cur, subject: e.target.value }))}
                    >
                      <option value="Exercício de direitos (Lei n.º 22/11)">
                        Exercício de direitos do titular (Lei n.º 22/11)
                      </option>
                      <option value="Relato de Segurança / Privacidade">
                        Relato de Segurança ou Incidente de Privacidade
                      </option>
                      <option value="Canal de Denúncia / Compliance">
                        Canal de Denúncia / Compliance
                      </option>
                    </select>
                  </div>
                  <div className="kp-field">
                    <label htmlFor="kp-r-name">Nome (ou pseudónimo)</label>
                    <input
                      id="kp-r-name"
                      type="text"
                      required
                      placeholder="Ex.: Nádia Tchissola"
                      value={reportForm.name}
                      onChange={(e) => setReportForm((cur) => ({ ...cur, name: e.target.value }))}
                    />
                  </div>
                  <div className="kp-field">
                    <label htmlFor="kp-r-email">E-mail para resposta</label>
                    <input
                      id="kp-r-email"
                      type="email"
                      required
                      placeholder="seu.email@exemplo.ao"
                      value={reportForm.email}
                      onChange={(e) => setReportForm((cur) => ({ ...cur, email: e.target.value }))}
                    />
                  </div>
                  <div className="kp-field">
                    <label htmlFor="kp-r-phone">Telemóvel (+244 — opcional)</label>
                    <input
                      id="kp-r-phone"
                      type="tel"
                      placeholder="+244 923 000 000"
                      value={reportForm.phone}
                      onChange={(e) => setReportForm((cur) => ({ ...cur, phone: e.target.value }))}
                    />
                  </div>
                  <div className="kp-field">
                    <label htmlFor="kp-r-msg">Descrição detalhada</label>
                    <textarea
                      id="kp-r-msg"
                      rows={4}
                      required
                      placeholder="Descreva o seu pedido de privacidade, acesso/retificação de dados ou relato..."
                      value={reportForm.message}
                      onChange={(e) => setReportForm((cur) => ({ ...cur, message: e.target.value }))}
                    />
                  </div>
                  {reportStatus.err && (
                    <div style={{ color: '#B42318', fontSize: '12.5px', fontWeight: 700 }}>
                      {reportStatus.err}
                    </div>
                  )}
                </form>
              )}
            </div>

            <div className="kp-modal-foot">
              <span style={{ fontSize: '12px', color: '#536379' }}>
                Alternativa direta: <strong>privacidade@kondo.co.ao</strong>
              </span>
              {reportStatus.sent ? (
                <button
                  type="button"
                  className="kp-btn-primary"
                  onClick={() => setReportOpen(false)}
                >
                  Concluir
                </button>
              ) : (
                <button
                  type="submit"
                  form="kp-report-form"
                  className="kp-btn-primary"
                  disabled={reportStatus.sending}
                >
                  <Send size={14} />
                  <span>{reportStatus.sending ? 'A enviar...' : 'Enviar com sigilo'}</span>
                </button>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
