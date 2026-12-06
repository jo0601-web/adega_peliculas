// Adaptador local exclusivo do Live Server. Não substitui o SQLite em produção.
const demo = ['localhost', '127.0.0.1', '[::1]'].includes(location.hostname) && location.port === '5500';
async function demoFetch(url, options = {}) {
    const u = new URL(url, location.href), p = u.pathname.replace(/^\/api\//, ''), b = JSON.parse(options.body || '{}'), method = options.method || 'GET';
    const key = 'adega-peliculas-v2', hours = ['08:00', '09:30', '11:00', '13:30', '15:00', '16:30'];
    const base = { Comum: [60, 90, 40, 60, 80, 120], 'Fumê': [90, 130, 60, 90, 110, 160], 'Cerâmica': [250, 380, 150, 220, 300, 450], Nano: [350, 520, 200, 300, 400, 600] };
    const s = JSON.parse(localStorage.getItem(key) || 'null') || { precos: Object.entries(base).flatMap(([pelicula, v]) => ['laterais', 'traseiro', 'parabrisa'].map((vidro, i) => ({ pelicula, vidro, minimo: v[i * 2], maximo: v[i * 2 + 1] }))), ag: [], orc: [], bl: [], id: 0 };
    const reply = (data, status = 200) => new Response(JSON.stringify(data), { status, headers: { 'Content-Type': 'application/json' } }), err = (erro, status = 400) => reply({ erro }, status), save = () => localStorage.setItem(key, JSON.stringify(s));
    const occupied = (data, hora, ignore) => s.ag.some(a => a.id !== ignore && a.data === data && a.hora === hora && a.status !== 'Cancelado') || s.bl.some(a => a.data === data && a.hora === hora);
    const future = (d, h) => hours.includes(h) && new Date(d + 'T' + h + ':00').getTime() > Date.now();
    const data = u.searchParams.get('data');
    if (p === 'precos' || p === 'admin/precos' && method === 'GET')
        return reply(s.precos);
    if (p === 'horarios')
        return reply(hours.map(hora => ({ hora, livre: future(data, hora) && !occupied(data, hora) })));
    if (p === 'orcamento') {
        const rows = s.precos.filter(r => r.pelicula === b.pelicula && b.vidros?.includes(r.vidro));
        if (!b.veiculo?.trim() || !rows.length)
            return err('Informe veículo e vidros');
        let minimo = 0;
        let maximo = 0;
        for (const linha of rows) {
            minimo += linha.minimo;
            maximo += linha.maximo;
        }
        s.orc.push({ ...b, vidros: b.vidros.join(','), minimo, maximo, id: ++s.id, criado: new Date().toLocaleString('pt-BR'), status: 'Pendente' });
        save();
        return reply({ minimo, maximo, id: s.id });
    }
    if (p === 'agendamentos') {
        if (!future(b.data, b.hora) || !b.nome?.trim() || (!b.whatsapp && !b.email) || (b.whatsapp && !/^\d{10,11}$/.test(b.whatsapp.replace(/\D/g, ''))) || (b.email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(b.email)))
            return err('Dados inválidos');
        if (occupied(b.data, b.hora))
            return err('Horário ocupado', 409);
        const q = s.orc.find(o => o.id === b.orcamento_id && o.status === 'Pendente');
        if (b.orcamento_id && !q)
            return err('Orçamento indisponível');
        if (q)
            q.status = 'Aprovado';
        const id = ++s.id;
        s.ag.push({ ...b, id, status: 'Pendente', valor: 0 });
        save();
        return reply({ id }, 201);
    }
    if (p === 'admin/resumo')
        return reply({ agendamentosHoje: s.ag.filter(a => a.data === data && ['Pendente', 'Confirmado'].includes(a.status)).length, orcamentosPendentes: s.orc.filter(o => o.status === 'Pendente').length, faturamentoMes: s.ag.filter(a => a.status === 'Concluído' && a.data.slice(0, 7) === data?.slice(0, 7)).reduce((n, a) => n + a.valor, 0) });
    if (p === 'admin/agenda')
        return reply(s.ag.filter(a => a.data === data && ['Pendente', 'Confirmado'].includes(a.status)).sort((a, b) => a.hora.localeCompare(b.hora)));
    if (p === 'admin/historico')
        return reply(s.ag.filter(a => ['Concluído', 'Cancelado'].includes(a.status)).sort((a, b) => b.data.localeCompare(a.data)));
    if (p === 'admin/orcamentos')
        return reply(s.orc.slice().reverse());
    if (p === 'admin/clientes') {
        const m = new Map();
        for (const a of s.ag) {
            const c = m.get(a.whatsapp || a.email) || { nome: a.nome, whatsapp: a.whatsapp, email: a.email, visitas: 0, ultima: '' };
            c.visitas++;
            if (a.data > c.ultima)
                c.ultima = a.data;
            m.set(a.whatsapp || a.email, c);
        }
        return reply([...m.values()]);
    }
    if (p === 'admin/bloqueios') {
        if (!future(b.data, b.hora) || occupied(b.data, b.hora))
            return err('Horário inválido ou ocupado');
        s.bl.push(b);
        save();
        return reply({ ok: true });
    }
    if (p === 'admin/precos' && method === 'PUT') {
        const r = s.precos.find(r => r.pelicula === b.pelicula && r.vidro === b.vidro);
        if (!r || !Number.isFinite(b.minimo) || !Number.isFinite(b.maximo) || b.minimo < 0 || b.maximo < b.minimo)
            return err('Valores inválidos');
        Object.assign(r, b);
        save();
        return reply({ ok: true });
    }
    if (p.startsWith('admin/agendamentos/')) {
        const a = s.ag.find(a => a.id === Number(p.split('/').pop()));
        if (!a)
            return err('Não encontrado', 404);
        if (!['Pendente', 'Confirmado', 'Concluído', 'Cancelado'].includes(b.status))
            return err('Status inválido');
        if (b.status !== 'Cancelado' && occupied(a.data, a.hora, a.id))
            return err('Horário ocupado', 409);
        if (b.valor != null && (!Number.isFinite(b.valor) || b.valor < 0))
            return err('Valor inválido');
        a.status = b.status;
        const q = s.orc.find(o => o.id === a.orcamento_id);
        if (q)
            q.status = b.status === 'Concluído' ? 'Finalizado' : b.status === 'Cancelado' ? 'Cancelado' : 'Aprovado';
        if (b.valor != null)
            a.valor = b.valor;
        save();
        return reply({ ok: true });
    }
    return err('Rota desconhecida', 404);
}
// Escolhe entre os dados locais e a API do Node.js.
function requestApi(url, options) { if (demo) {
    return demoFetch(url, options);
} return fetch(url, options); }
if (demo)
    document.addEventListener('DOMContentLoaded', () => { const n = document.createElement('div'); n.textContent = 'Modo demonstração local — dados neste navegador. Use apenas dados fictícios.'; n.style.cssText = 'position:fixed;bottom:0;left:0;right:0;background:#fff3cd;color:#493800;padding:6px;text-align:center;font:12px sans-serif;z-index:9999'; document.body.append(n); });
