/**
 * E-lixo BH - Aplicação de Geolocalização para Descarte de Resíduos Eletrônicos
 * V Jornada de Pesquisa Aplicada - Tecnologia, Sustentabilidade e Cidadania Digital
 */

class ELixoBH {
    constructor() {
        this.pontosColeta = [];
        this.posicaoUsuario = null;
        this.inicializarElementos();
        this.carregarDados();
        this.configurarEventos();
    }

    inicializarElementos() {
        this.getLocationBtn = document.getElementById('getLocationBtn');
        this.statusMessage = document.getElementById('statusMessage');
        this.resultsList = document.getElementById('resultsList');
        this.locationSection = document.getElementById('location-section');
        this.resultsSection = document.getElementById('resultsSection');
    }

    async carregarDados() {
        try {
            const response = await fetch('PONTOS.JSON');
            this.pontosColeta = await response.json();
        } catch (error) {
            console.error('Erro ao carregar pontos de coleta:', error);
            // Fallback para dados hardcoded
            this.pontosColeta = this.getDadosFallback();
        }
    }

    getDadosFallback() {
        return [
            {
                "id": 1,
                "nome": "Ponto de Entrega Voluntária - Savassi",
                "endereco": "Praça da Savassi, Savassi, Belo Horizonte - MG",
                "lat": -19.9415,
                "lng": -43.9350,
                "tipos": ["Baterias", "Celulares", "Lâmpadas", "Pilhas"]
            },
            {
                "id": 2,
                "nome": "Ecoponto Venda Nova",
                "endereco": "R. Maria Borborema, 80 - Venda Nova, BH - MG",
                "lat": -19.9880,
                "lng": -43.9340,
                "tipos": ["Eletrodomésticos", "Eletrônicos", "Pilhas"]
            },
            {
                "id": 3,
                "nome": "Ponto Comum BH - Centro",
                "endereco": "Av. Amazonas, 2245 - Centro, BH - MG",
                "lat": -19.9180,
                "lng": -43.9370,
                "tipos": ["Celulares", "Computadores", "Periféricos"]
            },
            {
                "id": 4,
                "nome": "Ecocentro Barreiro",
                "endereco": "R. Padre João, 123 - Barreiro, BH - MG",
                "lat": -20.0280,
                "lng": -44.0090,
                "tipos": ["Todos os tipos", "Eletroeletrônicos grandes"]
            },
            {
                "id": 5,
                "nome": "Ponto SLBEN - Contagem",
                "endereco": "Av. João César, 1900 - Contagem, MG",
                "lat": -19.9310,
                "lng": -44.0500,
                "tipos": ["Pilhas", "Baterias", "Lâmpadas"]
            },
            {
                "id": 6,
                "nome": "Ecoponto Buritis",
                "endereco": "R. José Rodrigues Pereira, 555 - Buritis, BH - MG",
                "lat": -19.8780,
                "lng": -43.9740,
                "tipos": ["Eletrônicos pequenos", "Pilhas", "Cabos"]
            }
        ];
    }

    configurarEventos() {
        this.getLocationBtn.addEventListener('click', () => this.obterLocalizacao());
        
        // Auto-localização se já autorizado
        if (navigator.permissions) {
            navigator.permissions.query({ name: 'geolocation' }).then(permission => {
                if (permission.state === 'granted') {
                    setTimeout(() => this.obterLocalizacao(), 1000);
                }
            });
        }
    }

    obterLocalizacao() {
        this.getLocationBtn.disabled = true;
        this.mostrarStatus('Obtendo sua localização precisa...', 'loading');

        if (!navigator.geolocation) {
            this.mostrarErro('Geolocalização não é suportada neste navegador.');
            return;
        }

        const opcoes = {
            enableHighAccuracy: false,
            timeout: 30000,
            maximumAge: 300000
        };

        navigator.geolocation.getCurrentPosition(
            (posicao) => this.sucessoLocalizacao(posicao),
            (erro) => this.erroLocalizacao(erro),
            opcoes
        );
    }

    sucessoLocalizacao(posicao) {
        this.posicaoUsuario = {
            lat: posicao.coords.latitude,
            lng: posicao.coords.longitude,
            precisao: posicao.coords.accuracy
        };

        this.mostrarStatus(`Localização obtida! Precisão: ${(this.posicaoUsuario.precisao || 0).toFixed(0)}m`, 'success');
        
        setTimeout(() => {
            this.locationSection.style.display = 'none';
            this.exibirResultados();
        }, 1500);
    }

    erroLocalizacao(erro) {
        this.getLocationBtn.disabled = false;
        let mensagem = 'Erro ao obter localização: ';
        
        switch (erro.code) {
            case erro.PERMISSION_DENIED:
                mensagem += 'Permissão negada. Permita o acesso à localização.';
                break;
            case erro.POSITION_UNAVAILABLE:
                mensagem += 'Localização indisponível. Verifique sua conexão.';
                break;
            case erro.TIMEOUT:
                mensagem += 'Tempo limite excedido. Tente novamente.';
                break;
            default:
                mensagem += 'Erro desconhecido.';
        }
        
        this.mostrarErro(mensagem);
    }

    exibirResultados() {
        const pontosOrdenados = this.pontosColeta
            .map(ponto => ({
                ...ponto,
                distancia: this.calcularDistancia(
                    this.posicaoUsuario.lat, 
                    this.posicaoUsuario.lng, 
                    ponto.lat, 
                    ponto.lng
                )
            }))
            .sort((a, b) => a.distancia - b.distancia);

        this.resultsList.innerHTML = '';
        
        pontosOrdenados.forEach((ponto, index) => {
            const distanciaTexto = this.formatarDistancia(ponto.distancia);
            const card = this.criarCardPonto(ponto, distanciaTexto, index);
            this.resultsList.appendChild(card);
        });

        this.resultsSection.style.display = 'block';
        this.resultsSection.scrollIntoView({ behavior: 'smooth' });
    }

    calcularDistancia(lat1, lng1, lat2, lng2) {
        const R = 6371; // Raio da Terra em km
        const toRad = x => x * Math.PI / 180;

        const dLat = toRad(lat2 - lat1);
        const dLng = toRad(lng2 - lng1);
        
        const a = Math.sin(dLat/2) * Math.sin(dLat/2) +
                Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) *
                Math.sin(dLng/2) * Math.sin(dLng/2);
        
        const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
        return R * c;
    }

    formatarDistancia(distancia) {
        return distancia < 1 
            ? `${(distancia * 1000).toFixed(0)}m` 
            : `${distancia.toFixed(1)}km`;
    }

    criarCardPonto(ponto, distanciaTexto, index) {
        const div = document.createElement('div');
        div.className = 'point-card';
        div.style.animationDelay = `${index * 0.1}s`;
        
        div.innerHTML = `
            <div class="point-icon">
                <i class="fas fa-${index === 0 ? 'map-marker-alt' : 'recycle'}"></i>
            </div>
            <div class="point-info">
                <h3>${ponto.nome}</h3>
                <div class="endereco">
                    <i class="fas fa-map-marker-alt"></i>
                    ${ponto.endereco}
                </div>
                <div class="tipos">
                    <i class="fas fa-trash-alt"></i>
                    Aceita: ${ponto.tipos.join(', ')}
                </div>
                <div class="distance-badge">
                    <i class="fas fa-route"></i>
                    ${distanciaTexto}
                </div>
            </div>
        `;
        
        return div;
    }

    mostrarStatus(mensagem, tipo) {
        this.statusMessage.innerHTML = `
            ${tipo === 'loading' ? '<div class="loading-spinner"></div>' : ''}
            ${mensagem}
        `;
        this.statusMessage.className = `status-message status-${tipo}`;
    }

    mostrarErro(mensagem) {
        this.mostrarStatus(mensagem, 'error');
    }
}

// Inicialização da aplicação
document.addEventListener('DOMContentLoaded', () => {
    new ELixoBH();
});