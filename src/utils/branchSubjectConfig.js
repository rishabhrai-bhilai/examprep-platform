import {
  Zap, Magnet, Waves, Cog, Factory, SlidersHorizontal, Gauge, CircuitBoard, BatteryCharging,
  Microchip, Activity, Binary, RadioTower, Scale, Dumbbell, Wrench, Droplets, Flame, Thermometer, Hammer,
  ClipboardList, Columns3, Building2, Landmark, Construction, Mountain, CloudRain, Recycle, TrafficCone, Map
} from 'lucide-react'

// Card styling for the subjects of the GATE branches other than CS (EE, EC, ME,
// CE; the CS subjects, General Aptitude and Engineering Mathematics are styled
// inline in each page's getSubjectConfig). Returns null for any other subject.
const make = (icon, color, to, label) => ({
  icon,
  colorClass: `text-${color}-500 bg-${color}-500/10 dark:bg-${color}-500/20 border-${color}-500/20`,
  gradientClass: `from-${color}-500/5 to-${to}-500/5 hover:border-${color}-500 dark:hover:border-${color}-500`,
  badgeColor: `bg-${color}-500/10 text-${color}-650 dark:text-${color}-400`,
  label
})

// Tailwind only ships classes it can see in source, so the full class names
// are spelled out once here for each colour pair used above.
// text-yellow-500 bg-yellow-500/10 dark:bg-yellow-500/20 border-yellow-500/20 from-yellow-500/5 to-amber-500/5 hover:border-yellow-500 dark:hover:border-yellow-500 text-yellow-650 dark:text-yellow-400
// text-sky-500 bg-sky-500/10 dark:bg-sky-500/20 border-sky-500/20 from-sky-500/5 to-blue-500/5 hover:border-sky-500 dark:hover:border-sky-500 text-sky-650 dark:text-sky-400
// text-violet-500 bg-violet-500/10 dark:bg-violet-500/20 border-violet-500/20 from-violet-500/5 to-purple-500/5 hover:border-violet-500 dark:hover:border-violet-500 text-violet-650 dark:text-violet-400
// text-amber-500 bg-amber-500/10 dark:bg-amber-500/20 border-amber-500/20 from-amber-500/5 to-orange-500/5 hover:border-amber-500 dark:hover:border-amber-500 text-amber-650 dark:text-amber-400
// text-emerald-500 bg-emerald-500/10 dark:bg-emerald-500/20 border-emerald-500/20 from-emerald-500/5 to-green-500/5 hover:border-emerald-500 dark:hover:border-emerald-500 text-emerald-650 dark:text-emerald-400
// text-indigo-500 bg-indigo-500/10 dark:bg-indigo-500/20 border-indigo-500/20 from-indigo-500/5 to-violet-500/5 hover:border-indigo-500 dark:hover:border-indigo-500 text-indigo-650 dark:text-indigo-400
// text-teal-500 bg-teal-500/10 dark:bg-teal-500/20 border-teal-500/20 from-teal-500/5 to-cyan-500/5 hover:border-teal-500 dark:hover:border-teal-500 text-teal-650 dark:text-teal-400
// text-rose-500 bg-rose-500/10 dark:bg-rose-500/20 border-rose-500/20 from-rose-500/5 to-red-500/5 hover:border-rose-500 dark:hover:border-rose-500 text-rose-650 dark:text-rose-400
// text-cyan-500 bg-cyan-500/10 dark:bg-cyan-500/20 border-cyan-500/20 from-cyan-500/5 to-sky-500/5 hover:border-cyan-500 dark:hover:border-cyan-500 text-cyan-650 dark:text-cyan-400
const CONFIG = {
  // GATE EE
  'Electric Circuits': make(Zap, 'yellow', 'amber', 'Network theorems, transients, AC analysis, two-ports'),
  'Electromagnetic Fields': make(Magnet, 'sky', 'blue', 'Gauss, Ampere, Faraday, Maxwell equations'),
  'Signals and Systems': make(Waves, 'violet', 'purple', 'LTI systems, Fourier, Laplace, Z-transform'),
  'Electrical Machines': make(Cog, 'amber', 'orange', 'Transformers, DC, induction and synchronous machines'),
  'Power Systems': make(Factory, 'emerald', 'green', 'Lines, load flow, faults, stability, protection'),
  'Control Systems': make(SlidersHorizontal, 'indigo', 'violet', 'Transfer functions, root locus, Bode, state space'),
  'Electrical and Electronic Measurements': make(Gauge, 'teal', 'cyan', 'Bridges, meters, instrument transformers, errors'),
  'Analog and Digital Electronics': make(CircuitBoard, 'rose', 'red', 'Diodes, transistors, op-amps, logic circuits'),
  'Power Electronics': make(BatteryCharging, 'cyan', 'sky', 'Converters, choppers, inverters, PWM'),
  // GATE EC ('Control Systems' is shared with EE)
  'Networks, Signals and Systems': make(Waves, 'violet', 'purple', 'Network theorems, LTI systems, transforms'),
  'Electronic Devices': make(Microchip, 'teal', 'cyan', 'Semiconductors, PN junction, BJT, MOSFET'),
  'Analog Circuits': make(Activity, 'rose', 'red', 'Amplifiers, op-amps, feedback, oscillators'),
  'Digital Circuits': make(Binary, 'amber', 'orange', 'Logic, combinational and sequential circuits'),
  Communications: make(RadioTower, 'emerald', 'green', 'Modulation, digital communication, information theory'),
  Electromagnetics: make(Magnet, 'sky', 'blue', 'Maxwell equations, transmission lines, antennas'),
  // GATE ME
  'Engineering Mechanics': make(Scale, 'sky', 'blue', 'Statics, friction, dynamics of particles and bodies'),
  'Strength of Materials': make(Dumbbell, 'rose', 'red', 'Stress, strain, bending, torsion, columns'),
  'Theory of Machines': make(Cog, 'amber', 'orange', 'Mechanisms, gears, flywheels, vibrations'),
  'Machine Design': make(Wrench, 'indigo', 'violet', 'Failure theories, fatigue, joints, bearings'),
  'Fluid Mechanics': make(Droplets, 'cyan', 'sky', 'Statics, Bernoulli, pipe flow, boundary layer'),
  'Heat Transfer': make(Flame, 'yellow', 'amber', 'Conduction, convection, radiation, heat exchangers'),
  Thermodynamics: make(Thermometer, 'violet', 'purple', 'Laws, cycles, refrigeration, psychrometry'),
  'Manufacturing Engineering': make(Hammer, 'teal', 'cyan', 'Casting, forming, welding, machining, metrology'),
  'Industrial Engineering': make(ClipboardList, 'emerald', 'green', 'Planning, inventory, operations research'),
  // GATE CE
  'Solid Mechanics': make(Dumbbell, 'rose', 'red', 'Stress, strain, bending, torsion, columns'),
  'Structural Analysis': make(Columns3, 'indigo', 'violet', 'Trusses, influence lines, indeterminate structures'),
  'Concrete Structures': make(Building2, 'amber', 'orange', 'RCC limit state design, prestressed concrete'),
  'Steel Structures': make(Landmark, 'sky', 'blue', 'Tension and compression members, connections'),
  'Construction Materials and Management': make(Construction, 'yellow', 'amber', 'Materials, PERT/CPM, estimation'),
  'Geotechnical Engineering': make(Mountain, 'teal', 'cyan', 'Soil mechanics, consolidation, foundations'),
  'Fluid Mechanics and Hydraulics': make(Droplets, 'cyan', 'sky', 'Pipe and open channel flow, hydraulic jump'),
  'Hydrology and Irrigation': make(CloudRain, 'violet', 'purple', 'Hydrographs, groundwater, irrigation'),
  'Environmental Engineering': make(Recycle, 'emerald', 'green', 'Water and wastewater treatment, pollution'),
  'Transportation Engineering': make(TrafficCone, 'rose', 'red', 'Highway design, pavements, traffic'),
  'Geomatics Engineering': make(Map, 'indigo', 'violet', 'Surveying, levelling, GPS, remote sensing')
}

export const branchSubjectConfig = (subject) => CONFIG[subject] || null
