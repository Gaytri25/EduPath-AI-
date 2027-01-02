import { motion, useReducedMotion } from 'motion/react'
import { GraduationCap } from 'lucide-react'

const navigation = [
  { id: 'dashboard', label: 'Dashboard' },
  { id: 'resume', label: 'Resume Intelligence' },
  { id: 'skill-gap', label: 'Skill Gap Analysis' },
  { id: 'learning-plan', label: 'Learning Plan' },
  { id: 'practice', label: 'Practice Center' },
  { id: 'progress', label: 'Progress & Mentor' },
]

function MvpShell({ activeView, onNavigate, children }) {
  const reduceMotion = useReducedMotion()

  return (
    <div className="relative isolate min-h-screen overflow-hidden bg-[#11131b] text-[#f4f4fb]">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -top-56 left-1/3 -z-10 size-[34rem] rounded-full bg-[#8985f4]/[0.07] blur-[120px]"
      />
      <header className="sticky top-0 z-30 border-b border-white/10 bg-[#151722]/95 backdrop-blur-xl">
        <div className="mx-auto flex max-w-6xl flex-col gap-4 px-4 py-4 sm:px-6 lg:flex-row lg:items-center lg:justify-between">
          <div className="flex items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <div className="flex size-10 items-center justify-center rounded-xl bg-[#8885f4]/15 text-[#a6a4ff]">
                <GraduationCap aria-hidden="true" size={22} />
              </div>
              <div>
                <p className="text-sm font-semibold tracking-wide">EduPath AI</p>
                <p className="text-xs text-[#9b9cad]">Your learning workspace</p>
              </div>
            </div>
            <span className="rounded-full border border-[#d6b46a]/25 bg-[#d6b46a]/10 px-3 py-1 text-[10px] font-semibold tracking-[0.12em] text-[#e2c781] uppercase sm:text-xs">
              Rule-based demo · not AI-generated
            </span>
          </div>

          <nav
            aria-label="Learning workspace"
            className="-mx-1 flex gap-1 overflow-x-auto pb-1 lg:mx-0 lg:pb-0"
          >
            {navigation.map((item) => (
              <motion.button
                aria-current={activeView === item.id ? 'page' : undefined}
                className={`shrink-0 rounded-xl px-3 py-2 text-sm font-medium transition focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#aaa8ff] motion-reduce:transition-none ${
                  activeView === item.id
                    ? 'bg-white/10 text-white shadow-[inset_0_-2px_0_#aaa8ff]'
                    : 'text-[#a9aabb] hover:bg-white/[0.06] hover:text-white'
                }`}
                key={item.id}
                onClick={() => onNavigate(item.id)}
                whileHover={reduceMotion ? undefined : { y: -1 }}
                whileTap={reduceMotion ? undefined : { scale: 0.98 }}
                type="button"
              >
                {item.label}
              </motion.button>
            ))}
          </nav>
        </div>
      </header>

      <motion.main
        animate={{ opacity: 1, y: 0 }}
        className="mx-auto max-w-6xl px-4 py-8 sm:px-6 sm:py-10"
        key={activeView}
        initial={{ opacity: 0, y: reduceMotion ? 0 : 8 }}
        transition={{ duration: reduceMotion ? 0 : 0.22, ease: 'easeOut' }}
      >
        {children}
      </motion.main>

      <footer className="mx-auto max-w-6xl px-4 pb-8 text-center text-xs text-[#858799] sm:px-6">
        Suggestions are locally generated from your profile and can be
        adjusted as you learn.
      </footer>
    </div>
  )
}

export default MvpShell
