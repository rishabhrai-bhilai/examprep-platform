// Builds src/data/topics_ee.json, the subject/topic list for GATE Electrical
// Engineering (EE), from the official GATE EE syllabus. General Aptitude is
// shared with CS; Engineering Mathematics starts from the CS list with the
// CS-only topics removed and the EE syllabus topics added.
//
//   node scripts/build-topics-ee.mjs

import fs from 'fs'
import path from 'path'
import { fileURLToPath } from 'url'

const root = path.join(path.dirname(fileURLToPath(import.meta.url)), '..')
const CS_TOPICS = JSON.parse(fs.readFileSync(path.join(root, 'src', 'data', 'topics.json'), 'utf8'))
const OUTPUT = path.join(root, 'src', 'data', 'topics_ee.json')

const sorted = list => [...new Set(list)].sort((a, b) => a.localeCompare(b))
const csList = name => CS_TOPICS.find(s => s.subject === name).topics

const MATHS_DROP = new Set(['Machine Learning', 'Queuing Theory', 'Convex Function', 'Singular Value Decomposition'])
const MATHS_ADD = [
  'Analytic Function', 'Cauchy Integral Theorem', 'Residue Theorem', 'Complex Integration', 'Fourier Series',
  'Laplace Transform', 'Partial Derivatives', 'Gradient', 'Curl', 'Line Integral', 'Surface Integral',
  'Gauss Divergence Theorem', 'Stokes Theorem', 'Green Theorem', 'Partial Differential Equation', 'Correlation',
  'Regression', 'Mean Median Mode', 'Root Finding', 'Numerical Integration', 'Numerical Solution of ODE',
  'Area and Volume'
]

const EE = {
  'Electric Circuits': [
    'Network Elements', 'Ideal Sources', 'Dependent Sources', 'KCL and KVL', 'Nodal Analysis', 'Mesh Analysis',
    'Thevenin Theorem', 'Norton Theorem', 'Superposition Theorem', 'Maximum Power Transfer', 'Reciprocity Theorem',
    'Transient Response', 'RL and RC Circuits', 'RLC Circuits', 'Sinusoidal Steady State', 'Phasors',
    'Power and Power Factor', 'Complex Power', 'Resonance', 'Two Port Networks', 'Three Phase Circuits',
    'Star Delta Transformation', 'Magnetically Coupled Circuits', 'Graph Theory of Networks',
    'Laplace Analysis of Circuits', 'Network Functions', 'Filters'
  ],
  'Electromagnetic Fields': [
    'Coulomb Law', 'Electric Field Intensity', 'Electric Flux Density', 'Gauss Law', 'Divergence',
    'Electric Potential', 'Electric Dipole', 'Capacitance', 'Dielectrics', 'Boundary Conditions', 'Method of Images',
    'Biot Savart Law', 'Ampere Law', 'Curl', 'Magnetic Flux Density', 'Faraday Law', 'Lorentz Force', 'Inductance',
    'Magnetic Circuits', 'Energy in Fields', 'Maxwell Equations', 'Poynting Vector', 'Electromagnetic Waves',
    'Transmission Lines'
  ],
  'Signals and Systems': [
    'Signal Classification', 'Signal Operations', 'Unit Impulse and Step', 'LTI Systems', 'Convolution',
    'System Properties', 'Causality and Stability', 'Fourier Series', 'Fourier Transform', 'Laplace Transform',
    'Z Transform', 'Discrete Time Fourier Transform', 'DFT and FFT', 'Sampling Theorem', 'Frequency Response',
    'Energy and Power Signals', 'Correlation', 'Difference Equations', 'Filters'
  ],
  'Electrical Machines': [
    'Single Phase Transformer', 'Transformer Equivalent Circuit', 'Transformer Tests',
    'Transformer Efficiency and Regulation', 'Auto Transformer', 'Three Phase Transformer',
    'Parallel Operation of Transformers', 'DC Machines', 'DC Generator', 'DC Motor', 'Speed Control of DC Motor',
    'Starting of DC Motor', 'Armature Reaction and Commutation', 'Three Phase Induction Motor',
    'Induction Motor Equivalent Circuit', 'Torque Slip Characteristics', 'Starting of Induction Motor',
    'Speed Control of Induction Motor', 'Single Phase Induction Motor', 'Synchronous Generator', 'Synchronous Motor',
    'Voltage Regulation of Alternator', 'Parallel Operation of Alternators', 'Power Angle Characteristics',
    'Rotating Magnetic Field', 'Electromechanical Energy Conversion', 'Losses and Efficiency', 'Special Machines'
  ],
  'Power Systems': [
    'Power Generation', 'Transmission Line Parameters', 'Performance of Transmission Lines', 'ABCD Parameters',
    'Ferranti Effect', 'Corona', 'Insulators', 'Cables', 'Distribution Systems', 'Per Unit System',
    'Bus Admittance Matrix', 'Load Flow', 'Voltage Control', 'Reactive Power Compensation', 'Power Factor Correction',
    'Economic Load Dispatch', 'Symmetrical Faults', 'Symmetrical Components', 'Unsymmetrical Faults',
    'Power System Stability', 'Equal Area Criterion', 'Swing Equation', 'Protection', 'Relays', 'Circuit Breakers',
    'HVDC', 'FACTS', 'Frequency Control', 'Travelling Waves'
  ],
  'Control Systems': [
    'Block Diagrams', 'Signal Flow Graphs', 'Mathematical Modelling', 'Transfer Function', 'Time Response',
    'Steady State Error', 'Second Order Systems', 'Routh Hurwitz Criterion', 'Stability', 'Root Locus',
    'Frequency Response', 'Bode Plot', 'Polar Plot', 'Nyquist Criterion', 'Gain and Phase Margin', 'Compensators',
    'PID Controllers', 'State Space Analysis', 'State Transition Matrix', 'Controllability and Observability',
    'Feedback Principles', 'Sampled Data Systems'
  ],
  'Electrical and Electronic Measurements': [
    'Bridges', 'Potentiometers', 'Measurement of Voltage and Current', 'PMMC Instruments', 'Moving Iron Instruments',
    'Electrodynamometer Instruments', 'Measurement of Power', 'Wattmeters', 'Energy Meters', 'Power Factor Meters',
    'Instrument Transformers', 'Oscilloscopes', 'Digital Voltmeters', 'Multimeters', 'Error Analysis',
    'Measurement of Resistance', 'Measurement of Inductance and Capacitance', 'Q Meter',
    'Frequency and Phase Measurement'
  ],
  'Analog and Digital Electronics': [
    'Diodes', 'Diode Circuits', 'Rectifiers', 'Clippers and Clampers', 'Zener Diode', 'BJT', 'BJT Biasing', 'MOSFET',
    'MOSFET Biasing', 'Small Signal Analysis', 'Amplifiers', 'Frequency Response of Amplifiers',
    'Feedback Amplifiers', 'Oscillators', 'Operational Amplifiers', 'Op Amp Applications', 'Active Filters',
    'Voltage Regulators', 'Timers', 'Number Systems', 'Boolean Algebra', 'Logic Gates', 'Combinational Circuits',
    'Multiplexers', 'Flip Flops', 'Counters', 'Shift Registers', 'Sequential Circuits', 'ADC and DAC',
    'Logic Families', 'Microprocessors', 'Sample and Hold'
  ],
  'Power Electronics': [
    'Power Semiconductor Devices', 'Thyristors', 'Triggering and Commutation', 'Diode Rectifiers',
    'Controlled Rectifiers', 'Single Phase Converters', 'Three Phase Converters', 'Dual Converters',
    'DC to DC Converters', 'Buck Converter', 'Boost Converter', 'Buck Boost Converter', 'Choppers', 'Inverters',
    'PWM Techniques', 'Voltage Source Inverters', 'AC Voltage Controllers', 'Cycloconverters', 'Harmonics',
    'Power Factor', 'Snubbers', 'Drives'
  ]
}

const out = [
  { subject: 'General Aptitude', topics: csList('General Aptitude') },
  { subject: 'Engineering Mathematics', topics: sorted([...csList('Engineering Mathematics').filter(t => !MATHS_DROP.has(t)), ...MATHS_ADD]) },
  ...Object.entries(EE).map(([subject, topics]) => ({ subject, topics: sorted(topics) }))
]
fs.writeFileSync(OUTPUT, JSON.stringify(out, null, 2) + '\n')
out.forEach(s => console.log(`${s.subject}: ${s.topics.length}`))
