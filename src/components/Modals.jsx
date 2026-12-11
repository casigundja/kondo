import React from 'react';
import { BrandWordmark, EcoModalVisual } from './BrandAssets';

export function ContactModal({ v, isMobile = false }) {
  if (!v.modalOpen) return null;

  return (
    <div className={`x-mo ${isMobile ? 'ct-mo ' : ''}${v.mOutCls}`} onClick={v.closeModal}>
      <div
        className="x-md"
        style={{ '--fx': `${v.mFx}px`, '--fy': `${v.mFy}px` }}
        role="dialog"
        aria-modal="true"
        aria-label="Quero ter o KONDO!"
        onClick={v.stop}
      >
        {isMobile ? (
          <div className="x-mtop">
            <BrandWordmark color="#142B4A" height={27} />
            <button type="button" className="x-mx" onClick={v.closeModal} aria-label="Fechar">
              <svg className="ic" width="20" height="20" viewBox="0 0 24 24" aria-hidden="true">
                <path d="M18 6 6 18" />
                <path d="m6 6 12 12" />
              </svg>
            </button>
          </div>
        ) : (
          <button type="button" className="x-mx" onClick={v.closeModal} aria-label="Fechar">
            <svg className="ic" width="20" height="20" viewBox="0 0 24 24" aria-hidden="true">
              <path d="M18 6 6 18" />
              <path d="m6 6 12 12" />
            </svg>
          </button>
        )}

        {v.modalForm && (
          <>
            <h2 className="d4 x-mt">Quero ter o KONDO!</h2>
            <form className="x-fm" onSubmit={v.send} onKeyDown={v.formKey} noValidate>
              <label className={`x-fl ${v.fcNm}`}>
                <span>Nome completo</span>
                <span className="iw">
                  <input
                    type="text"
                    name="nome"
                    placeholder="O seu nome completo"
                    autoComplete="name"
                    onInput={v.inNm}
                    onBlur={v.blNm}
                  />
                  <i className="ok" aria-hidden="true">
                    <svg className="ic" width="14" height="14" viewBox="0 0 24 24" style={{ strokeWidth: '3' }} aria-hidden="true">
                      <path d="M20 6 9 17l-5-5" />
                    </svg>
                  </i>
                </span>
                {v.hasNmErr && (
                  <span className="x-er" role="alert">
                    <svg className="ic" width="16" height="16" viewBox="0 0 24 24" aria-hidden="true">
                      <circle cx="12" cy="12" r="10" />
                      <line x1="12" x2="12" y1="8" y2="12" />
                      <line x1="12" x2="12.01" y1="16" y2="16" />
                    </svg>
                    {v.NmErr}
                  </span>
                )}
              </label>

              <label className={`x-fl ${v.fcEm}`}>
                <span>E-mail</span>
                <span className="iw">
                  <input
                    type="email"
                    name="email"
                    placeholder="voce@administradora.co.ao"
                    autoComplete="email"
                    onInput={v.inEm}
                    onBlur={v.blEm}
                  />
                  <i className="ok" aria-hidden="true">
                    <svg className="ic" width="14" height="14" viewBox="0 0 24 24" style={{ strokeWidth: '3' }} aria-hidden="true">
                      <path d="M20 6 9 17l-5-5" />
                    </svg>
                  </i>
                </span>
                {v.hasEmErr && (
                  <span className="x-er" role="alert">
                    <svg className="ic" width="16" height="16" viewBox="0 0 24 24" aria-hidden="true">
                      <circle cx="12" cy="12" r="10" />
                      <line x1="12" x2="12" y1="8" y2="12" />
                      <line x1="12" x2="12.01" y1="16" y2="16" />
                    </svg>
                    {v.EmErr}
                  </span>
                )}
              </label>

              <label className={`x-fl ${v.fcPh}`}>
                <span>Telemóvel (Angola)</span>
                <span className="iw">
                  <input
                    type="tel"
                    name="telefone"
                    placeholder="+244 923 000 000"
                    autoComplete="tel"
                    inputMode="numeric"
                    onInput={v.inPh}
                    onBlur={v.blPh}
                  />
                  <i className="ok" aria-hidden="true">
                    <svg className="ic" width="14" height="14" viewBox="0 0 24 24" style={{ strokeWidth: '3' }} aria-hidden="true">
                      <path d="M20 6 9 17l-5-5" />
                    </svg>
                  </i>
                </span>
                {v.hasPhErr && (
                  <span className="x-er" role="alert">
                    <svg className="ic" width="16" height="16" viewBox="0 0 24 24" aria-hidden="true">
                      <circle cx="12" cy="12" r="10" />
                      <line x1="12" x2="12" y1="8" y2="12" />
                      <line x1="12" x2="12.01" y1="16" y2="16" />
                    </svg>
                    {v.PhErr}
                  </span>
                )}
              </label>

              <label className={`x-fl x-sel ${v.fcCg}`}>
                <span>Função / Cargo</span>
                <span className="iw">
                  <select name="cargo" required autoComplete="organization-title" onChange={v.inCg} defaultValue="">
                    <option value="" disabled>
                      Selecione
                    </option>
                    <option value="Síndico">Síndico / Comissão de Moradores</option>
                    <option value="Administradora">Administradora de Condomínios</option>
                    <option value="Morador">Morador</option>
                    <option value="Outros">Outros</option>
                  </select>
                </span>
              </label>

              <label className="x-ck">
                <input type="checkbox" name="aceite" onChange={v.inAc} />
                <span>
                  Aceito receber o contacto de um especialista da KONDO, conforme a{' '}
                  <a href="#topo" onClick={(e) => e.preventDefault()}>
                    Política de privacidade
                  </a>
                  .
                </span>
              </label>

              <button type="button" className="x-send" disabled={v.sendOff} onClick={v.send}>
                {v.sending && (
                  <svg className="ic sp" width="20" height="20" viewBox="0 0 24 24" aria-hidden="true">
                    <path d="M21 12a9 9 0 1 1-6.219-8.56" />
                  </svg>
                )}
                {v.sendTxt}
              </button>

              {v.hasSendErr && (
                <span className="x-send-er" role="alert">
                  <svg className="ic" width="16" height="16" viewBox="0 0 24 24" aria-hidden="true">
                    <circle cx="12" cy="12" r="10" />
                    <line x1="12" x2="12" y1="8" y2="12" />
                    <line x1="12" x2="12.01" y1="16" y2="16" />
                  </svg>
                  {v.SendErr}
                </span>
              )}
            </form>

            {v.askOpen && (
              <div className="x-ask" role="alertdialog" aria-label="Sair sem enviar?">
                <b>Sair sem enviar?</b>
                <p>Os dados que digitou ainda não foram enviados.</p>
                <div className="bt">
                  <button type="button" className="st" onClick={v.askStay}>
                    Continuar a preencher
                  </button>
                  <button type="button" className="lv" onClick={v.askLeave}>
                    Sair
                  </button>
                </div>
              </div>
            )}
          </>
        )}

        {v.modalOk && (
          <div className="x-ok">
            <span className="tk">
              <svg className="ic" width="32" height="32" viewBox="0 0 24 24" style={{ strokeWidth: '3' }} aria-hidden="true">
                <path d="M20 6 9 17l-5-5" />
              </svg>
            </span>
            <h2 className="d4">Recebemos os seus dados</h2>
            <p className="b1">Um especialista da nossa equipa em Luanda vai entrar em contacto consigo o mais rápido possível.</p>
            <a href="#" className="x-back" onClick={v.closeModal}>
              Voltar para a página
            </a>
          </div>
        )}
      </div>
    </div>
  );
}

export function EcoDetailModal({ v, isMobile = false }) {
  if (!v.ecoOpen) return null;

  return (
    <div className={`x-mo em-mo ${v.ecoOutCls}`} onClick={v.ecoClose}>
      <div
        className={`em em5 k-${v.ecoKey}`}
        style={{ '--fx': `${v.eFx}px`, '--fy': `${v.eFy}px` }}
        role="dialog"
        aria-modal="true"
        aria-label={v.ecoName}
        onClick={v.stop}
      >
        <button type="button" className="x-mx" onClick={v.ecoClose} aria-label="Fechar">
          <svg className="ic" width="20" height="20" viewBox="0 0 24 24" aria-hidden="true">
            <path d="M18 6 6 18" />
            <path d="m6 6 12 12" />
          </svg>
        </button>

        <div className="lft">
          <div className="em-hd">
            <span className="em-eb">{v.ecoEb}</span>
            <h3 className="d4 em-t">
              <em>{v.ecoHl}</em> {v.ecoH}
              {v.ecoH2 && (
                <>
                  <br />
                  {v.ecoH2}
                </>
              )}
            </h3>
          </div>

          <div className="em-list">
            {v.ecoItems.map((item, idx) => (
              <button
                key={idx}
                type="button"
                className={`em-i ${item.cls}`}
                onClick={item.pick}
                aria-expanded={item.ax}
              >
                <span className="em-h">
                  <i className={`ei i-${item.ik}`} aria-hidden="true" />
                  <span>{item.t}</span>
                </span>
                <span className="em-b">
                  <span className="em-bi">
                    <span className="d">{item.d}</span>
                  </span>
                </span>
                <span className="bar" aria-hidden="true">
                  <i />
                </span>
                {isMobile && (
                  <span className="em-ip" aria-hidden="true">
                    <span className="em-ipi">
                      <span className={`em-ipf ${item.fr}`}>
                        <EcoModalVisual visualId={item.visualId} />
                      </span>
                    </span>
                  </span>
                )}
              </button>
            ))}
          </div>
        </div>

        <div className="em-img" aria-hidden="true">
          {v.ecoItems.map((item, idx) => (
            <div key={idx} className={`em-pic ${item.cls} ${item.fr}`}>
              <EcoModalVisual visualId={item.visualId} />
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

export function MobileNavDrawer({ v }) {
  if (!v.menuOpen) return null;

  return (
    <div className="m-nav" role="dialog" aria-modal="true" aria-label="Menu">
      <div className="m-nav-top">
        <BrandWordmark color="#142B4A" height={27} />
        <button type="button" className="m-x" onClick={v.navClose} aria-label="Fechar menu">
          <svg className="ic" width="20" height="20" viewBox="0 0 24 24" aria-hidden="true">
            <path d="M18 6 6 18" />
            <path d="m6 6 12 12" />
          </svg>
        </button>
      </div>
      <nav className="m-nav-l" aria-label="Secções">
        <a href="#administradora" onClick={v.navGo} style={{ '--i': '0' }}>
          Gestão conectada
        </a>
        <a href="#perfis" onClick={v.navGo} style={{ '--i': '1' }}>
          Perfis
        </a>
        <a href="#desafios" onClick={v.navGo} style={{ '--i': '2' }}>
          Um só KONDO
        </a>
        <a href="#ecossistema" onClick={v.navGo} style={{ '--i': '3' }}>
          Soluções
        </a>
        <a href="#marketplace" onClick={v.navGo} style={{ '--i': '4' }}>
          Marketplace
        </a>
        <a href="#numeros" onClick={v.navGo} style={{ '--i': '5' }}>
          Resultados
        </a>
        <a
          href="/login"
          onClick={(e) => {
            v.navGo();
            if (v.openAdmin) v.openAdmin(e);
          }}
          style={{ '--i': '6', color: '#167C80', display: 'inline-flex', alignItems: 'center', gap: '10px' }}
        >
          <svg className="ic" width="20" height="20" viewBox="0 0 24 24" aria-hidden="true">
            <circle cx="12" cy="8" r="4.5" />
            <path d="M4.5 20.5a7.5 7.5 0 0 1 15 0" />
          </svg>
          <span>Entrar</span>
        </a>
      </nav>
      <div className="m-nav-f">
        <a href="#" className="btn" onClick={v.navCta}>
          Quero o KONDO agora
          <span className="ba">
            <svg className="ic" width="16" height="16" viewBox="0 0 24 24" style={{ strokeWidth: '2.5' }} aria-hidden="true">
              <path d="m9 18 6-6-6-6" />
            </svg>
          </span>
        </a>
      </div>
    </div>
  );
}
