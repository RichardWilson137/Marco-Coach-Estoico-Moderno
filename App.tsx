
import React, { useState } from 'react';
import LiveStoicAssistant from './components/LiveStoicAssistant';
import { BookOpen, Sparkles, MessageCircle } from 'lucide-react';

const App: React.FC = () => {
  const [view, setView] = useState<'home' | 'assistant'>('home');

  return (
    <div className="min-h-screen bg-gradient-to-br from-[#0f0c29] via-[#302b63] to-[#24243e] text-white selection:bg-amber-500/30">
      {/* Navigation */}
      <nav className="fixed top-0 left-0 right-0 z-50 flex justify-between items-center px-8 py-4 bg-black/20 backdrop-blur-md border-b border-white/10">
        <div className="flex items-center gap-2 cursor-pointer" onClick={() => setView('home')}>
          <div className="w-10 h-10 bg-amber-500 rounded-full flex items-center justify-center shadow-[0_0_15px_rgba(245,158,11,0.5)]">
            <Sparkles className="text-[#0f0c29]" size={24} />
          </div>
          <span className="font-cinzel text-xl font-bold tracking-wider hidden sm:inline">Manual Estoico Moderno</span>
        </div>
        
        <div className="flex gap-6">
          <button 
            onClick={() => setView('home')}
            className={`transition-colors hover:text-amber-400 ${view === 'home' ? 'text-amber-500 underline underline-offset-8' : 'text-gray-300'}`}
          >
            Inicio
          </button>
          <button 
            onClick={() => setView('assistant')}
            className={`transition-colors hover:text-amber-400 ${view === 'assistant' ? 'text-amber-500 underline underline-offset-8' : 'text-gray-300'}`}
          >
            Asistente de Voz
          </button>
        </div>
      </nav>

      {/* Content */}
      <main className="pt-24 pb-12 px-4 max-w-7xl mx-auto">
        {view === 'home' ? (
          <div className="flex flex-col items-center text-center space-y-12 py-12 animate-in fade-in slide-in-from-bottom-8 duration-700">
            <div className="space-y-6 max-w-3xl">
              <h1 className="text-5xl md:text-7xl font-cinzel font-bold text-amber-500 drop-shadow-2xl">
                Sabiduría para el Siglo XXI
              </h1>
              <p className="text-xl md:text-2xl text-gray-300 font-light leading-relaxed">
                Una fusión de la disciplina del estoicismo clásico, la luz transformadora de Aïvanhov y la visión expansiva de Nación Cósmica.
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-8 w-full">
              <Card 
                icon={<BookOpen className="text-amber-500" size={32} />}
                title="Dicotomía de Control"
                desc="Aprende a distinguir qué está realmente bajo tu mando y qué no, para encontrar la verdadera libertad."
              />
              <Card 
                icon={<Sparkles className="text-amber-500" size={32} />}
                title="Alquimia Espiritual"
                desc="Transmuta tus sombras en luz, elevando tu vibración a través de la voluntad y la consciencia."
              />
              <Card 
                icon={<MessageCircle className="text-amber-500" size={32} />}
                title="Decreto Cósmico"
                desc="'Quiero estar bien, en paz conmigo mismo y con los demás y vivir con propósito'."
              />
            </div>

            <button 
              onClick={() => setView('assistant')}
              className="mt-12 px-8 py-4 bg-amber-600 hover:bg-amber-500 text-[#0f0c29] font-bold text-lg rounded-full shadow-lg shadow-amber-900/20 transform transition-all hover:scale-105 active:scale-95 flex items-center gap-3"
            >
              Iniciar Conversación Consciente
              <Sparkles size={20} />
            </button>
          </div>
        ) : (
          <LiveStoicAssistant />
        )}
      </main>

      <footer className="mt-auto py-8 text-center text-gray-500 text-sm border-t border-white/5">
        <p>© 2024 Richard Wilson - Manual Estoico Moderno</p>
      </footer>
    </div>
  );
};

const Card: React.FC<{ icon: React.ReactNode; title: string; desc: string }> = ({ icon, title, desc }) => (
  <div className="p-8 bg-white/5 rounded-3xl border border-white/10 hover:border-amber-500/30 transition-all group backdrop-blur-sm">
    <div className="mb-4 transform group-hover:scale-110 transition-transform">{icon}</div>
    <h3 className="text-xl font-cinzel font-bold mb-2 text-amber-500">{title}</h3>
    <p className="text-gray-400 font-light">{desc}</p>
  </div>
);

export default App;
