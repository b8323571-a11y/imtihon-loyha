import React, { useState } from 'react';
import { Zap, ArrowRight, ShoppingCart, Percent } from 'lucide-react';
import { Product } from '../types';

interface HeroBannerProps {
  onExploreClick: () => void;
  onOpenAIChat: () => void;
  featuredProduct?: Product;
  onViewProduct?: (product: Product) => void;
}

export const HeroBanner: React.FC<HeroBannerProps> = ({
  onExploreClick,
  onOpenAIChat
}) => {
  const [activeSlide, setActiveSlide] = useState(0);

  const slides = [
    {
      badge: 'Super Aksiya',
      titleHighlight: 'Aura Market –',
      titleMain: 'Siz uchun eng yaxshisi!',
      subtitle: 'Barcha kerakli mahsulotlar bir joyda!',
      buttonText: 'Xarid qilish →',
      action: onExploreClick
    },
    {
      badge: 'AI Tavsiya',
      titleHighlight: 'Sun’iy Intellekt –',
      titleMain: 'Aqlli shopping yordamchisi!',
      subtitle: 'Budjetingizga mos eng sara gadjetlarni toping!',
      buttonText: 'AI Maslahat →',
      action: onOpenAIChat
    },
    {
      badge: 'Tezkor Yetkazish',
      titleHighlight: 'Butun O‘zbekistonga –',
      titleMain: 'Eshigingizgacha 24 soatda!',
      subtitle: '1 000 000 so‘mdan yuqori barcha xaridlarga bepul yetkazish.',
      buttonText: 'Katalogni ko‘rish →',
      action: onExploreClick
    }
  ];

  const currentSlide = slides[activeSlide];

  return (
    <div id="hero-section" className="relative w-full rounded-[32px] overflow-hidden bg-gradient-to-r from-[#170e33] via-[#1b123d] to-[#251552] border border-purple-500/25 shadow-2xl shadow-purple-950/60 p-6 sm:p-10 my-4 select-none">
      
      {/* Background glowing atmospheric lights */}
      <div className="absolute top-0 right-1/4 w-96 h-96 bg-[#7000FF]/25 rounded-full blur-3xl pointer-events-none" />
      <div className="absolute bottom-0 right-10 w-80 h-80 bg-[#c084fc]/15 rounded-full blur-3xl pointer-events-none" />

      <div className="relative z-10 grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
        
        {/* Left Column: Text & CTA */}
        <div className="lg:col-span-7 space-y-6">
          
          {/* Badge: ⚡ Super Aksiya */}
          <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-white/10 backdrop-blur-md border border-white/15 text-white text-xs font-black shadow-sm">
            <Zap className="w-3.5 h-3.5 text-amber-400 fill-amber-400 animate-pulse" />
            <span>{currentSlide.badge}</span>
          </div>

          {/* Heading */}
          <div className="space-y-1">
            <h2 className="text-3xl sm:text-4xl lg:text-5xl font-black tracking-tight leading-[1.15] text-white">
              <span className="text-transparent bg-clip-text bg-gradient-to-r from-[#c084fc] via-[#a855f7] to-[#7000FF]">
                {currentSlide.titleHighlight}
              </span>
              <br />
              <span>{currentSlide.titleMain}</span>
            </h2>

            <p className="text-sm sm:text-base text-slate-300 font-medium pt-2 max-w-md">
              {currentSlide.subtitle}
            </p>
          </div>

          {/* Primary CTA Button */}
          <div className="pt-2 flex items-center gap-4">
            <button
              onClick={currentSlide.action}
              className="px-7 py-3.5 rounded-full bg-gradient-to-r from-[#7000FF] to-[#9333ea] hover:from-[#6000db] hover:to-[#7e22ce] text-white font-extrabold text-sm sm:text-base shadow-xl shadow-[#7000FF]/40 active:scale-95 transition-all duration-200 cursor-pointer flex items-center gap-2"
            >
              <span>{currentSlide.buttonText}</span>
            </button>
          </div>

          {/* Carousel Dots */}
          <div className="flex items-center gap-2 pt-4">
            {slides.map((_, idx) => (
              <button
                key={idx}
                onClick={() => setActiveSlide(idx)}
                className={`transition-all duration-300 rounded-full cursor-pointer ${
                  activeSlide === idx
                    ? 'w-6 h-2 bg-[#7000FF]'
                    : 'w-2 h-2 bg-white/30 hover:bg-white/50'
                }`}
                aria-label={`Slayd ${idx + 1}`}
              />
            ))}
          </div>

        </div>

        {/* Right Column: 3D Glossy Floating Shopping Bag Artwork matching mockup */}
        <div className="lg:col-span-5 relative flex items-center justify-center">
          
          {/* Floating Percent Badge */}
          <div className="absolute top-2 left-6 w-12 h-12 rounded-2xl bg-white/10 backdrop-blur-md border border-white/20 flex items-center justify-center text-purple-300 text-lg font-black shadow-lg shadow-purple-950/40 animate-bounce duration-1000 z-20">
            <Percent className="w-6 h-6" />
          </div>

          {/* Floating Cart Badge */}
          <div className="absolute bottom-6 right-2 w-12 h-12 rounded-2xl bg-white/10 backdrop-blur-md border border-white/20 flex items-center justify-center text-purple-300 text-lg font-black shadow-lg shadow-purple-950/40 z-20">
            <ShoppingCart className="w-6 h-6" />
          </div>

          {/* Main 3D Bag Image extracted from mockup */}
          <div className="relative group cursor-pointer" onClick={onExploreClick}>
            <div className="absolute inset-0 bg-[#7000FF]/40 rounded-full blur-2xl transform scale-75 group-hover:scale-90 transition-transform duration-500" />
            <img 
              src="/assets/ui/hero_bag.png" 
              alt="Aura Market 3D Shopping Bag" 
              className="relative z-10 max-h-72 w-auto object-contain filter drop-shadow-[0_20px_35px_rgba(112,0,255,0.45)] group-hover:scale-105 transition-transform duration-500"
            />
          </div>

        </div>

      </div>

    </div>
  );
};
