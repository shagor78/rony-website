import { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import {
  Briefcase,
  Code2,
  Download,
  FileText,
  GraduationCap,
  Laptop,
  Mail,
  Star,
  TrendingUp,
} from 'lucide-react';
import type { ProfileData } from '../types/portfolio.ts';
import { createCutoutDataUrl } from '../utils/portraitCutout.ts';

interface HeroSectionProps {
  profile: ProfileData;
  experienceCount: number;
  educationCount: number;
  projectCount: number;
  onDownloadCv: () => void;
  onOpenResume: () => void;
  onContactClick: () => void;
}

export function HeroSection({
  profile,
  experienceCount,
  educationCount,
  projectCount,
  onDownloadCv,
  onOpenResume,
  onContactClick,
}: HeroSectionProps) {
  const roles = [
    'Turning Ideas into Reality',
    ...(profile.typingRoles.length > 0
      ? profile.typingRoles
      : ['Sales Representative', 'Computer Science Student', 'IT Enthusiast']),
  ];

  const [roleIndex, setRoleIndex] = useState(0);
  const [displayedText, setDisplayedText] = useState(roles[0] ?? '');
  const [isDeleting, setIsDeleting] = useState(false);
  const [imageError, setImageError] = useState(false);
  const [cutoutSrc, setCutoutSrc] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    setImageError(false);
    setCutoutSrc(null);
    if (!profile.avatarUrl) return;
    createCutoutDataUrl(profile.avatarUrl).then((url) => {
      if (active && url) {
        setCutoutSrc(url);
      }
    });
    return () => {
      active = false;
    };
  }, [profile.avatarUrl]);

  useEffect(() => {
    const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const currentRole = roles[roleIndex % roles.length] || '';
    if (prefersReduced) {
      setDisplayedText(currentRole);
      return;
    }

    let timeout: ReturnType<typeof setTimeout>;
    if (!isDeleting && displayedText.length < currentRole.length) {
      timeout = setTimeout(() => {
        setDisplayedText(currentRole.slice(0, displayedText.length + 1));
      }, 50);
    } else if (!isDeleting && displayedText.length === currentRole.length) {
      timeout = setTimeout(() => setIsDeleting(true), 2400);
    } else if (isDeleting && displayedText.length > 0) {
      timeout = setTimeout(() => {
        setDisplayedText(currentRole.slice(0, displayedText.length - 1));
      }, 28);
    } else {
      setIsDeleting(false);
      setRoleIndex((prev) => (prev + 1) % roles.length);
    }

    return () => clearTimeout(timeout);
  }, [displayedText, isDeleting, roleIndex, roles]);

  // Split "MD. RONI" so first part is crisp white and final word is electric blue
  const nameParts = profile.fullName.trim().split(/\s+/);
  const firstPart = nameParts.length > 1 ? nameParts.slice(0, -1).join(' ') : profile.fullName;
  const lastPart = nameParts.length > 1 ? nameParts[nameParts.length - 1] : '';

  const renderTypedLine = (text: string) => {
    if (text.startsWith('Turning ')) {
      const rest = text.slice('Turning '.length);
      return (
        <>
          <span className="text-white">Turning </span>
          <span className="text-sky-400 underline decoration-sky-400/50 underline-offset-4">
            {rest}
          </span>
        </>
      );
    }
    return <span className="text-sky-400">{text}</span>;
  };

  const activeAvatarSrc = cutoutSrc || profile.avatarUrl;

  return (
    <section
      id="home"
      className="relative min-h-[min(calc(100svh-4rem),740px)] flex flex-col justify-between overflow-hidden bg-gradient-to-br from-[#020817] via-[#061840] to-[#030e2b] text-white pt-3 sm:pt-4 lg:pt-5 pb-0"
    >
      {/* Ambient radial lighting */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -top-24 right-[6%] w-[520px] h-[520px] rounded-full bg-sky-500/20 blur-[110px]"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute bottom-0 left-[-6%] w-[420px] h-[420px] rounded-full bg-blue-700/20 blur-[120px]"
      />

      <div className="relative z-10 flex-1 w-full max-w-6xl mx-auto px-4 sm:px-6 flex items-stretch">
        <div className="w-full grid grid-cols-1 lg:grid-cols-12 gap-3 sm:gap-6 lg:gap-8 items-stretch">
          {/* Left Typographic Column (2nd on mobile below image, 1st on desktop) */}
          <motion.div
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.35 }}
            className="order-2 lg:order-1 lg:col-span-7 flex flex-col justify-start pt-1 sm:pt-5 lg:pt-5 xl:pt-6 pb-14 sm:pb-16 lg:pb-24"
          >
            <div className="self-start">
              <span className="inline-block px-3 sm:px-3.5 py-1 rounded-lg border border-sky-400/35 bg-sky-500/10 text-xs sm:text-sm font-medium text-sky-300">
                {profile.designation}
              </span>
            </div>

            <h1 className="mt-2.5 sm:mt-4 font-display text-4xl sm:text-6xl lg:text-7xl font-bold tracking-tight text-balance">
              <span className="text-white">{firstPart}</span>
              {lastPart && (
                <>
                  {' '}
                  <span className="text-sky-400">{lastPart}</span>
                </>
              )}
            </h1>

            <p className="mt-1 sm:mt-2 font-display text-lg sm:text-2xl font-semibold text-white">
              {profile.company}
            </p>

            <div className="mt-2 sm:mt-4 min-h-[2rem] sm:min-h-[2.5rem] flex items-center text-xl sm:text-3xl font-medium">
              <span className="leading-snug">
                {renderTypedLine(displayedText)}
                <span
                  aria-hidden="true"
                  className="inline-block w-0.5 h-5 sm:h-7 ml-1 bg-sky-400 align-middle animate-pulse"
                />
              </span>
            </div>

            <p className="mt-2.5 sm:mt-4 text-xs sm:text-base leading-relaxed text-slate-300 max-w-lg">
              {profile.heroSummary}
            </p>

            <div className="mt-4 sm:mt-7 flex flex-nowrap sm:flex-wrap items-center gap-2 sm:gap-3.5 overflow-x-auto">
              <button
                type="button"
                onClick={onDownloadCv}
                className="inline-flex items-center gap-1.5 sm:gap-2 px-3.5 py-2 sm:px-6 sm:py-3 rounded-full bg-sky-500 hover:bg-sky-400 text-white text-xs sm:text-sm font-semibold shadow-lg shadow-sky-500/25 transition-colors whitespace-nowrap shrink-0"
              >
                <Download className="w-3.5 h-3.5 sm:w-4 sm:h-4" aria-hidden="true" />
                <span>Download CV</span>
              </button>

              <button
                type="button"
                onClick={onContactClick}
                className="inline-flex items-center gap-1.5 sm:gap-2 px-3.5 py-2 sm:px-6 sm:py-3 rounded-full border border-sky-400/45 bg-[#07163a]/70 hover:bg-sky-500/15 text-white text-xs sm:text-sm font-semibold transition-colors whitespace-nowrap shrink-0"
              >
                <Mail className="w-3.5 h-3.5 sm:w-4 sm:h-4" aria-hidden="true" />
                <span>Contact Me</span>
              </button>

              <button
                type="button"
                onClick={onOpenResume}
                className="inline-flex items-center gap-1.5 sm:gap-2 px-2 sm:px-4 py-2 sm:py-2.5 text-xs sm:text-sm font-medium text-slate-300 hover:text-sky-300 transition-colors whitespace-nowrap shrink-0"
              >
                <FileText className="w-3.5 h-3.5 sm:w-4 sm:h-4" aria-hidden="true" />
                <span className="sm:hidden">Resume</span>
                <span className="hidden sm:inline">Printable Resume</span>
              </button>
            </div>

            {/* 4-Column Stat Bar below Buttons */}
            <div className="mt-5 sm:mt-10 pt-4 sm:pt-6 border-t border-sky-500/20 grid grid-cols-2 sm:grid-cols-4 gap-3.5 sm:gap-5">
              <div className="flex items-center gap-3">
                <Briefcase className="w-5 h-5 text-sky-400 shrink-0" aria-hidden="true" />
                <div>
                  <p className="font-mono text-lg font-bold text-white tabular-nums leading-none">
                    {experienceCount}+
                  </p>
                  <p className="mt-1 text-xs text-slate-400">Experience</p>
                </div>
              </div>

              <div className="flex items-center gap-3 sm:border-l sm:border-sky-500/20 sm:pl-4">
                <GraduationCap className="w-5 h-5 text-sky-400 shrink-0" aria-hidden="true" />
                <div>
                  <p className="font-mono text-lg font-bold text-white tabular-nums leading-none">
                    {educationCount}
                  </p>
                  <p className="mt-1 text-xs text-slate-400">Degrees</p>
                </div>
              </div>

              <div className="flex items-center gap-3 sm:border-l sm:border-sky-500/20 sm:pl-4">
                <Code2 className="w-5 h-5 text-sky-400 shrink-0" aria-hidden="true" />
                <div>
                  <p className="font-mono text-lg font-bold text-white tabular-nums leading-none">
                    {projectCount}+
                  </p>
                  <p className="mt-1 text-xs text-slate-400">Projects</p>
                </div>
              </div>

              <div className="flex items-center gap-3 sm:border-l sm:border-sky-500/20 sm:pl-4">
                <Star className="w-5 h-5 text-sky-400 shrink-0" aria-hidden="true" />
                <div>
                  <p className="font-mono text-lg font-bold text-white tabular-nums leading-none">
                    100%
                  </p>
                  <p className="mt-1 text-xs text-slate-400">Dedication</p>
                </div>
              </div>
            </div>
          </motion.div>

          {/* Right Portrait Column (1st on mobile at top, 2nd on desktop) */}
          <motion.div
            initial={{ opacity: 0, scale: 0.96 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.45 }}
            className="order-1 lg:order-2 lg:col-span-5 flex items-end justify-center relative pb-0 lg:self-end"
          >
            <div className="relative w-[250px] h-[250px] sm:w-[340px] sm:h-[350px] lg:w-[480px] lg:h-[500px] xl:w-[610px] xl:h-[630px] flex items-end justify-center shrink-0">
              {/* Concentric electric-blue halo SVG (vector radial gradient avoids browser box-shadow banding) */}
              <svg
                aria-hidden="true"
                viewBox="0 0 420 420"
                className="pointer-events-none absolute top-0 left-1/2 -translate-x-1/2 w-[215px] h-[215px] sm:w-[295px] sm:h-[295px] lg:w-[410px] lg:h-[410px] xl:w-[510px] xl:h-[510px]"
              >
                <defs>
                  <radialGradient id="heroOuterHalo" cx="50%" cy="50%" r="50%">
                    <stop offset="0%" stopColor="#38bdf8" stopOpacity="0.34" />
                    <stop offset="55%" stopColor="#0ea5e9" stopOpacity="0.20" />
                    <stop offset="82%" stopColor="#2563eb" stopOpacity="0.06" />
                    <stop offset="100%" stopColor="#0ea5e9" stopOpacity="0" />
                  </radialGradient>
                  <radialGradient id="heroRingGlow" cx="50%" cy="50%" r="50%">
                    <stop offset="72%" stopColor="#38bdf8" stopOpacity="0" />
                    <stop offset="88%" stopColor="#38bdf8" stopOpacity="0.30" />
                    <stop offset="94%" stopColor="#38bdf8" stopOpacity="0.55" />
                    <stop offset="100%" stopColor="#38bdf8" stopOpacity="0" />
                  </radialGradient>
                </defs>
                <circle
                  cx="210"
                  cy="210"
                  r="208"
                  fill="url(#heroOuterHalo)"
                  stroke="#38bdf8"
                  strokeOpacity="0.24"
                  strokeWidth="1"
                />
                <circle cx="210" cy="210" r="196" fill="url(#heroRingGlow)" />
                <circle
                  cx="210"
                  cy="210"
                  r="182"
                  fill="none"
                  stroke="#38bdf8"
                  strokeOpacity="0.88"
                  strokeWidth="2.2"
                />
              </svg>

              {/* Floating Tech Icon Orbs */}
              <div
                aria-hidden="true"
                className="absolute -left-2 sm:left-0 lg:left-4 top-8 sm:top-12 xl:top-16 w-9 h-9 sm:w-11 sm:h-11 rounded-full border border-sky-400/35 bg-[#061840]/90 shadow-lg flex items-center justify-center text-sky-400 z-20"
              >
                <Code2 className="w-4 h-4 sm:w-5 sm:h-5" />
              </div>
              <div
                aria-hidden="true"
                className="absolute -right-2 sm:right-0 lg:right-4 top-[34%] w-9 h-9 sm:w-11 sm:h-11 rounded-full border border-sky-400/35 bg-[#061840]/90 shadow-lg flex items-center justify-center text-sky-400 z-20"
              >
                <Laptop className="w-4 h-4 sm:w-5 sm:h-5" />
              </div>
              <div
                aria-hidden="true"
                className="hidden sm:flex absolute right-4 lg:right-8 bottom-24 lg:bottom-28 xl:bottom-36 w-11 h-11 rounded-full border border-sky-400/35 bg-[#061840]/90 shadow-lg items-center justify-center text-sky-400 z-20"
              >
                <TrendingUp className="w-5 h-5" />
              </div>

              {/* Seamless Portrait */}
              {activeAvatarSrc && !imageError ? (
                <img
                  src={activeAvatarSrc}
                  alt={`Portrait of ${profile.fullName}`}
                  referrerPolicy="no-referrer"
                  onError={() => setImageError(true)}
                  className={
                    cutoutSrc
                      ? 'relative z-10 w-[250px] h-[250px] sm:w-[340px] sm:h-[340px] lg:w-[480px] lg:h-[480px] xl:w-[610px] xl:h-[610px] max-w-none object-contain object-bottom select-none [mask-image:linear-gradient(to_bottom,black_82%,transparent_100%)] lg:[mask-image:none]'
                      : 'relative z-10 rounded-full w-48 h-48 sm:w-64 sm:h-64 object-cover object-top border-4 border-sky-400/80 mb-6 lg:mb-16 select-none'
                  }
                />
              ) : (
                <div className="relative z-10 mb-6 lg:mb-14 w-48 h-48 sm:w-64 sm:h-64 rounded-full flex flex-col items-center justify-center bg-[#061840] border-2 border-sky-400/60 text-center p-6">
                  <span className="font-display text-2xl sm:text-3xl font-bold text-white">
                    {profile.fullName}
                  </span>
                  <span className="mt-1 text-xs text-sky-300">{profile.designation}</span>
                </div>
              )}
            </div>
          </motion.div>
        </div>
      </div>

      {/* Low Sleek Electric-Blue Bottom Wave */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 bottom-0 z-20 leading-none"
      >
        <svg
          viewBox="0 0 1440 72"
          preserveAspectRatio="none"
          className="w-full h-10 sm:h-12 lg:h-14 block"
        >
          <path
            d="M0,22 C360,64 760,60 1100,52 C1280,48 1380,40 1440,34 L1440,72 L0,72 Z"
            className="fill-slate-50 dark:fill-[#090d16]"
          />
          <path
            d="M0,22 C360,64 760,60 1100,52 C1280,48 1380,40 1440,34"
            fill="none"
            stroke="#38bdf8"
            strokeWidth="2.5"
            strokeOpacity="0.7"
          />
        </svg>
      </div>
    </section>
  );
}
