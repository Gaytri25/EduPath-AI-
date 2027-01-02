import { motion, useReducedMotion } from 'motion/react'
import { ArrowUpRight, GraduationCap } from 'lucide-react'

function WelcomePage({ onStart }) {
  const reduceMotion = useReducedMotion()

  return (
    <main className="flex min-h-screen items-center justify-center px-6 py-16">
      <motion.section
        className="w-full max-w-2xl text-center"
        initial={{ opacity: 0, y: reduceMotion ? 0 : 16 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: reduceMotion ? 0 : 0.55, ease: 'easeOut' }}
      >
        <div className="mx-auto mb-8 flex size-14 items-center justify-center rounded-2xl bg-brand/10 text-brand">
          <GraduationCap aria-hidden="true" size={27} strokeWidth={1.8} />
        </div>
        <p className="mb-4 text-sm font-semibold tracking-[0.18em] text-brand uppercase">
          EduPath AI
        </p>
        <h1 className="text-4xl font-semibold tracking-tight text-ink sm:text-6xl">
          Make your next step
          <span className="block text-brand">a thoughtful one.</span>
        </h1>
        <p className="mx-auto mt-6 max-w-lg text-base leading-7 text-muted sm:text-lg">
          A more personal way to explore what you want to learn and where you
          want to go.
        </p>
        <motion.button
          className="mt-10 inline-flex items-center gap-2 rounded-full border border-line bg-white px-5 py-3 text-sm font-medium text-ink shadow-sm transition-colors hover:border-brand/30 hover:bg-brand/[0.03] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-brand active:scale-[0.98] motion-reduce:transition-none"
          onClick={onStart}
          type="button"
          whileTap={{ scale: 0.97 }}
        >
          Your learning journey starts here
          <ArrowUpRight aria-hidden="true" size={16} className="text-brand" />
        </motion.button>
      </motion.section>
    </main>
  )
}

export default WelcomePage
