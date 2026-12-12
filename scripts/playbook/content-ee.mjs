// GATE EE content for the PYQ Playbook (build.mjs --branch EE): the chapter map
// and the hand-written study notes. Every number in the playbook is computed
// from src/data/questions_ee.json; these are short notes in our own words.
//
// EE questions are tagged with fine topics (src/data/topics_ee.json), so a
// chapter is a list of those topics. A question counts in a chapter when one of
// its tags (in the same subject) is one of the chapter's topics.

export const CHAPTERS = {
  'Electric Circuits': [
    { name: 'Network Basics & Sources', topics: ['Network Elements', 'Ideal Sources', 'Dependent Sources', 'KCL and KVL', 'Star Delta Transformation', 'Graph Theory of Networks'] },
    { name: 'Network Theorems & Analysis', topics: ['Nodal Analysis', 'Mesh Analysis', 'Thevenin Theorem', 'Norton Theorem', 'Superposition Theorem', 'Maximum Power Transfer', 'Reciprocity Theorem'] },
    { name: 'Transients & Laplace Analysis', topics: ['Transient Response', 'RL and RC Circuits', 'RLC Circuits', 'Laplace Analysis of Circuits', 'Network Functions', 'Filters'] },
    { name: 'AC Steady State, Power & Resonance', topics: ['Sinusoidal Steady State', 'Phasors', 'Power and Power Factor', 'Complex Power', 'Resonance'] },
    { name: 'Three-Phase & Coupled Circuits', topics: ['Three Phase Circuits', 'Magnetically Coupled Circuits'] },
    { name: 'Two-Port Networks', topics: ['Two Port Networks'] }
  ],
  'Electromagnetic Fields': [
    { name: 'Electrostatics', topics: ['Coulomb Law', 'Electric Field Intensity', 'Electric Flux Density', 'Gauss Law', 'Divergence', 'Electric Potential', 'Electric Dipole', 'Energy in Fields'] },
    { name: 'Capacitance, Dielectrics & Boundaries', topics: ['Capacitance', 'Dielectrics', 'Boundary Conditions', 'Method of Images'] },
    { name: 'Magnetostatics & Inductance', topics: ['Biot Savart Law', 'Ampere Law', 'Curl', 'Magnetic Flux Density', 'Lorentz Force', 'Inductance', 'Magnetic Circuits'] },
    { name: 'Time-Varying Fields', topics: ['Faraday Law', 'Maxwell Equations', 'Transmission Lines'] }
  ],
  'Signals and Systems': [
    { name: 'Signals & Their Properties', topics: ['Signal Classification', 'Signal Operations', 'Energy and Power Signals', 'Unit Impulse and Step'] },
    { name: 'LTI Systems & Convolution', topics: ['LTI Systems', 'Convolution', 'System Properties', 'Causality and Stability', 'Difference Equations'] },
    { name: 'Fourier Series & Transform', topics: ['Fourier Series', 'Fourier Transform', 'Discrete Time Fourier Transform', 'Frequency Response', 'Filters'] },
    { name: 'Laplace & Z-Transform', topics: ['Laplace Transform', 'Z Transform'] },
    { name: 'Sampling', topics: ['Sampling Theorem'] }
  ],
  'Electrical Machines': [
    { name: 'Transformers', topics: ['Single Phase Transformer', 'Three Phase Transformer', 'Auto Transformer', 'Transformer Equivalent Circuit', 'Transformer Efficiency and Regulation', 'Transformer Tests', 'Parallel Operation of Transformers'] },
    { name: 'DC Machines', topics: ['DC Motor', 'DC Generator', 'DC Machines', 'Speed Control of DC Motor', 'Armature Reaction and Commutation', 'Starting of DC Motor'] },
    { name: 'Induction Machines', topics: ['Three Phase Induction Motor', 'Torque Slip Characteristics', 'Starting of Induction Motor', 'Induction Motor Equivalent Circuit', 'Speed Control of Induction Motor', 'Single Phase Induction Motor', 'Rotating Magnetic Field'] },
    { name: 'Synchronous Machines', topics: ['Synchronous Generator', 'Synchronous Motor', 'Power Angle Characteristics', 'Voltage Regulation of Alternator', 'Parallel Operation of Alternators'] },
    { name: 'Losses & Energy Conversion', topics: ['Losses and Efficiency', 'Electromechanical Energy Conversion'] }
  ],
  'Power Systems': [
    { name: 'Lines, Cables & Distribution', topics: ['Transmission Line Parameters', 'Performance of Transmission Lines', 'ABCD Parameters', 'Ferranti Effect', 'Cables', 'Insulators', 'Distribution Systems', 'Power Generation', 'HVDC', 'Travelling Waves'] },
    { name: 'Per Unit, Bus Matrices & Load Flow', topics: ['Per Unit System', 'Bus Admittance Matrix', 'Load Flow'] },
    { name: 'Fault Analysis', topics: ['Symmetrical Components', 'Unsymmetrical Faults', 'Symmetrical Faults'] },
    { name: 'Protection', topics: ['Protection', 'Relays', 'Circuit Breakers'] },
    { name: 'Stability', topics: ['Power System Stability', 'Equal Area Criterion', 'Swing Equation'] },
    { name: 'Dispatch, Control & Compensation', topics: ['Economic Load Dispatch', 'Frequency Control', 'Voltage Control', 'Reactive Power Compensation', 'Power Factor Correction'] }
  ],
  'Control Systems': [
    { name: 'Modelling & Transfer Functions', topics: ['Transfer Function', 'Block Diagrams', 'Signal Flow Graphs', 'Mathematical Modelling', 'Feedback Principles'] },
    { name: 'Time Response & Steady-State Error', topics: ['Time Response', 'Second Order Systems', 'Steady State Error'] },
    { name: 'Stability & Root Locus', topics: ['Stability', 'Routh Hurwitz Criterion', 'Root Locus'] },
    { name: 'Frequency Response', topics: ['Frequency Response', 'Bode Plot', 'Nyquist Criterion', 'Polar Plot', 'Gain and Phase Margin'] },
    { name: 'Compensators & Controllers', topics: ['Compensators', 'PID Controllers'] },
    { name: 'State Space', topics: ['State Space Analysis', 'State Transition Matrix', 'Controllability and Observability', 'Sampled Data Systems'] }
  ],
  'Electrical and Electronic Measurements': [
    { name: 'Indicating Instruments', topics: ['PMMC Instruments', 'Moving Iron Instruments', 'Electrodynamometer Instruments', 'Instrument Transformers', 'Digital Voltmeters', 'Oscilloscopes'] },
    { name: 'Bridges & R, L, C Measurement', topics: ['Bridges', 'Measurement of Inductance and Capacitance', 'Measurement of Resistance'] },
    { name: 'Power & Energy Measurement', topics: ['Measurement of Power', 'Wattmeters', 'Energy Meters'] },
    { name: 'V, I, Frequency & Error Analysis', topics: ['Measurement of Voltage and Current', 'Frequency and Phase Measurement', 'Error Analysis'] }
  ],
  'Analog and Digital Electronics': [
    { name: 'Diode Circuits', topics: ['Diode Circuits', 'Diodes', 'Zener Diode', 'Rectifiers', 'Clippers and Clampers', 'Voltage Regulators'] },
    { name: 'Transistors & Amplifiers', topics: ['BJT', 'BJT Biasing', 'MOSFET', 'MOSFET Biasing', 'Small Signal Analysis', 'Amplifiers', 'Feedback Amplifiers', 'Frequency Response of Amplifiers', 'Oscillators'] },
    { name: 'Op-Amps & Timers', topics: ['Operational Amplifiers', 'Op Amp Applications', 'Active Filters', 'Timers'] },
    { name: 'Combinational Logic', topics: ['Number Systems', 'Boolean Algebra', 'Logic Gates', 'Logic Families', 'Combinational Circuits', 'Multiplexers'] },
    { name: 'Sequential Logic', topics: ['Flip Flops', 'Sequential Circuits', 'Counters', 'Shift Registers'] },
    { name: 'Data Converters & Microprocessors', topics: ['ADC and DAC', 'Microprocessors'] }
  ],
  'Power Electronics': [
    { name: 'Power Devices & Commutation', topics: ['Power Semiconductor Devices', 'Thyristors', 'Triggering and Commutation', 'Snubbers'] },
    { name: 'Rectifiers & AC Controllers', topics: ['Diode Rectifiers', 'Controlled Rectifiers', 'Single Phase Converters', 'Three Phase Converters', 'AC Voltage Controllers', 'Power Factor'] },
    { name: 'DC-DC Converters', topics: ['DC to DC Converters', 'Buck Converter', 'Boost Converter', 'Buck Boost Converter', 'Choppers'] },
    { name: 'Inverters, PWM & Harmonics', topics: ['Inverters', 'Voltage Source Inverters', 'PWM Techniques', 'Harmonics'] },
    { name: 'Electric Drives', topics: ['Drives'] }
  ],
  'Engineering Mathematics': [
    { name: 'Linear Algebra', topics: ['Linear Algebra', 'Matrix', 'Determinant', 'Rank of Matrix', 'System of Equations', 'Gaussian Elimination', 'Eigen Value', 'Eigen Vector', 'Vector Space', 'Orthonormality'] },
    { name: 'Calculus', topics: ['Limits', 'Continuity', 'Continuity and Differentiability', 'Differentiation', 'Mean Value Theorem', 'Taylor Series', 'Maxima Minima', 'Integration', 'Definite Integral', 'Area and Volume', 'Partial Derivatives', 'Curves', 'Functions', 'Convergence', 'Polynomials', 'Number of Solutions'] },
    { name: 'Vector Calculus', topics: ['Vector Calculus', 'Gradient', 'Divergence', 'Curl', 'Line Integral', 'Surface Integral', 'Gauss Divergence Theorem', 'Stokes Theorem', 'Green Theorem'] },
    { name: 'Differential Equations & Transforms', topics: ['Differential Equation', 'Partial Differential Equation', 'Laplace Transform', 'Fourier Series'] },
    { name: 'Complex Variables', topics: ['Complex Number', 'Analytic Function', 'Complex Integration', 'Cauchy Integral Theorem', 'Residue Theorem'] },
    { name: 'Probability & Statistics', topics: ['Probability', 'Conditional Probability', 'Independent Events', 'Random Variable', 'Expectation', 'Variance', 'Probability Distribution', 'Probability Density Function', 'Uniform Distribution', 'Binomial Distribution', 'Poisson Distribution', 'Exponential Distribution', 'Continuous Distribution', 'Joint Distribution', 'Mean Median Mode', 'Correlation', 'Regression'] },
    { name: 'Numerical Methods', topics: ['Numerical Methods', 'Root Finding', 'Numerical Integration', 'Numerical Solution of ODE'] }
  ],
  'General Aptitude': [
    { name: 'Verbal Ability', topics: ['English Grammar', 'Tenses', 'Prepositions', 'Pronouns', 'Noun Verb Adjective', 'Most Appropriate Word', 'Most Appropriate Alternative', 'Word Meaning', 'Synonyms', 'Antonyms', 'Verbal Analogy', 'Analogy', 'Phrase Meaning', 'Phrasal Verb', 'Incorrect Sentence Part', 'Word Pairs', 'Sentence Ordering', 'Odd One'] },
    { name: 'Reading & Logical Reasoning', topics: ['Passage Reading', 'Logical Inference', 'Logical Reasoning', 'Verbal Reasoning', 'Statements Follow', 'Statement Sufficiency', 'Syllogism', 'Coding Decoding', 'Code Words', 'Seating Arrangement', 'Round Table Arrangement', 'Direction Sense', 'Narrative Sequencing', 'Calendar', 'Age Relation', 'Venn Diagram'] },
    { name: 'Quantitative Aptitude', topics: ['Percentage', 'Probability', 'Probability Density Function', 'Number System', 'Number Theory', 'Prime Numbers', 'Factors', 'LCM HCF', 'Fractions', 'Powers', 'Absolute Value', 'Functions', 'Algebra', 'Polynomials', 'Quadratic Equations', 'System of Equations', 'Counting', 'Permutation and Combination', 'Set Theory', 'Average', 'Median', 'Ratio Proportion', 'Profit Loss', 'Cost Market Price', 'Speed Time Distance', 'Work Time', 'Clock Time', 'Currency Notes', 'Number Series', 'Sequence Series', 'Arithmetic Series', 'Arithmetic Geometric Progression', 'Numerical Aptitude', 'Maxima Minima', 'Geometry', 'Lines', 'Circle', 'Triangles', 'Squares', 'Area', 'Curves', 'Coordinate Geometry', 'Three Dimensional Geometry', 'Trigonometry'] },
    { name: 'Data Interpretation & Spatial Reasoning', topics: ['Data Interpretation', 'Tabular Data', 'Bar Graph', 'Line Graph', 'Pie Chart', 'Contour Plots', 'Maps', 'Spatial Ability', 'Patterns In Two Dimensions', 'Counting Figure', 'Mirror Image', 'Image Rotation', 'Paper Folding', 'Assembling Pieces'] }
  ]
}

export const SUBJECT_NOTES = {
  'Electrical Machines': {
    short: 'Machines',
    tldr: [
      'The highest long-run average of the core subjects, though lighter in 2024-26. Transformers, induction, synchronous and DC machines all appear regularly.',
      'Induction motors are the most reliable source of marks: slip, torque-slip relations, the equivalent circuit, starting and speed control.',
      'Synchronous machines are mostly power-angle and phasor work: excitation, power factor, regulation and the V-curve idea.',
      'Nearly every question is a calculation built on one equivalent circuit. Draw it with every value labelled before you start.'
    ],
    watch: [
      ['Per-phase vs line values', 'Star or delta changes the per-phase voltage and current. Convert before using the equivalent circuit.'],
      ['Air-gap vs mechanical power', 'Rotor copper loss = s × air-gap power; mechanical power = (1 - s) × air-gap power.'],
      ['Transformer referral', 'Refer every impedance to one side with the square of the turns ratio before adding them.']
    ],
    order: 'Transformers -> Induction machines -> Synchronous machines -> DC machines'
  },
  'Power Systems': {
    short: 'Power Systems',
    tldr: [
      'Symmetrical components and fault analysis are the most-asked topics: sequence networks and fault currents in per unit.',
      'Per unit, the bus admittance matrix and load flow together bring the most questions: build Ybus by inspection and know the bus types.',
      'Stability (swing equation, equal-area criterion) and economic load dispatch are steady two-mark numericals.',
      'Transmission-line performance (ABCD constants, regulation, Ferranti effect) and protection round out the subject.'
    ],
    watch: [
      ['Per-unit bases', 'Change every impedance to the common base before combining. Mixed bases cause most wrong answers.'],
      ['Sequence-network connection', 'LG: series; LL: positive and negative in parallel; LLG: all three. Check the fault type twice.'],
      ['Equal-area limits', 'Use the post-fault power curve for the decelerating area and the clearing angle exactly as given.']
    ],
    order: 'Per unit & Ybus -> Fault analysis -> Load flow -> Stability -> Lines & protection -> Dispatch'
  },
  'Electric Circuits': {
    short: 'Circuits',
    tldr: [
      'The foundation for half the paper. Transients and network theorems (Thevenin, maximum power transfer) appear nearly every year.',
      'AC steady state: phasors, complex power and power factor, resonance and three-phase circuits.',
      'Dependent sources are common: apply the test-source method to find Thevenin resistance.',
      'Three-phase and coupled circuits are frequent; two-port parameters appear now and then.'
    ],
    watch: [
      ['Initial conditions', 'Inductor current and capacitor voltage cannot jump. Find them just before switching, then carry them over.'],
      ['RMS vs peak', 'Power uses RMS values. Check which one the question gives.'],
      ['Dot convention', 'The sign of the mutual term depends on where the currents enter relative to the dots.']
    ],
    order: 'Basics & theorems -> Transients -> AC steady state -> Three-phase & coupled -> Two-port'
  },
  'Analog and Digital Electronics': {
    short: 'Electronics',
    tldr: [
      'Op-amp circuits appear in every paper since 2018: inverting and non-inverting gains, integrators, comparators and active filters.',
      'Transistor circuits (BJT and MOSFET biasing, small-signal analysis) bring the most questions; digital logic adds quick marks.',
      'Digital logic: Boolean simplification, gates, multiplexers, flip-flops and counters. Diode and Zener circuits fill the rest.',
      'Microprocessors and data converters appear occasionally; learn the basics, not the details.'
    ],
    watch: [
      ['Ideal op-amp rules', 'Virtual short and zero input current only hold with negative feedback. Positive feedback means a comparator.'],
      ['Diode states', 'Assume each diode on or off, solve, then check the assumption. Redo if it fails.'],
      ['Counter modulus', 'Count the distinct states, including the reset state, before naming the modulus.']
    ],
    order: 'Op-amps -> Digital logic -> Diode circuits -> Transistor biasing & amplifiers -> Converters'
  },
  'Power Electronics': {
    short: 'Power Electronics',
    tldr: [
      'Converters are the core: controlled rectifiers (output voltage vs firing angle) and DC-DC converters (buck, boost, buck-boost).',
      'Inverters and PWM come with harmonic analysis: fundamental and harmonic components, and their RMS values.',
      'Device questions (thyristor turn-on, commutation, snubbers) are short and conceptual.',
      'Most questions need the average or RMS of a waveform. Sketch the waveform first.'
    ],
    watch: [
      ['Continuous vs discontinuous', 'Check the conduction mode before using the standard output-voltage formula.'],
      ['Average vs RMS', 'Output voltage uses the average; heating and power factor use RMS.'],
      ['Freewheeling diode', 'It changes the output waveform and the formula. Look for it in the circuit.']
    ],
    order: 'Rectifiers -> DC-DC converters -> Inverters & harmonics -> Devices -> Drives'
  },
  'Control Systems': {
    short: 'Control',
    tldr: [
      'Transfer functions and time response are the most-asked areas, with state space and Bode plots close behind.',
      'Time response: second-order parameters (damping, overshoot, settling time) and steady-state error from the error constants.',
      'Frequency response: Bode, Nyquist, gain and phase margins. Expect at least one plot-reading question.',
      'Root locus and compensators complete the set; learn the construction rules.'
    ],
    watch: [
      ['System type', 'Count the poles at the origin of the open-loop transfer function before choosing an error constant.'],
      ['Routh special cases', 'A zero in the first column or a row of zeros needs the standard fix, not a guess.'],
      ['Open vs closed loop', 'Bode and Nyquist use the open-loop function; stability is about the closed loop.']
    ],
    order: 'Transfer functions -> Time response -> Stability (Routh, root locus) -> Frequency response -> State space'
  },
  'Signals and Systems': {
    short: 'Signals',
    tldr: [
      'LTI systems and convolution are the base: impulse response, system properties, causality and stability.',
      'Transforms dominate: Fourier series and transform, Laplace and Z, usually as properties rather than long integrals.',
      'Sampling (Nyquist rate, aliasing) appears now and then, usually as a quick question.',
      'Many questions ask which properties a system has. Test each property with a simple counterexample.'
    ],
    watch: [
      ['Region of convergence', 'The same Laplace or Z expression can be causal or not; the ROC decides.'],
      ['Nyquist rate of products', 'Multiplying signals adds their bandwidths. Find the highest frequency first.'],
      ['Time scaling and shifting', 'Apply shift then scale carefully: x(at - b) = x(a(t - b/a)).']
    ],
    order: 'LTI systems & convolution -> Fourier -> Laplace & Z -> Sampling'
  },
  'Engineering Mathematics': {
    short: 'Engg. Maths',
    tldr: [
      'Linear algebra leads: eigenvalues and eigenvectors, rank and the solutions of linear systems.',
      'Calculus and vector calculus: maxima and minima, line and surface integrals, divergence and Stokes theorems.',
      'Complex variables (residues, Cauchy\'s formula) and differential equations are regular two-markers.',
      'Probability and statistics are smaller but steady; numerical methods appear now and then.'
    ],
    watch: [
      ['Eigenvalue shortcuts', 'Trace = sum of eigenvalues, determinant = product. Use them to check answers.'],
      ['Poles inside the contour', 'Only residues at poles inside the curve count. Check each pole\'s position.'],
      ['Linear vs non-linear ODE', 'Identify the equation type before picking a method.']
    ],
    order: 'Linear algebra -> Calculus & vector calculus -> Complex variables -> Differential equations -> Probability -> Numerical methods'
  },
  'Electrical and Electronic Measurements': {
    short: 'Measurements',
    tldr: [
      'Power measurement, bridges (balance equations for R, L and C) and error analysis are the most frequent topics.',
      'Power measurement: wattmeter connections, the two-wattmeter method and its power-factor relations.',
      'Instruments: PMMC and moving-iron behaviour, range extension with shunts and multipliers, instrument transformers.',
      'A small subject, about 3 marks a paper recently, and mostly numerical-answer questions.'
    ],
    watch: [
      ['Two-wattmeter readings', 'One reading goes negative when the power factor is below 0.5. Watch the sign.'],
      ['Limiting error', 'Relative errors add for products and quotients; absolute errors add for sums and differences.'],
      ['Average vs RMS response', 'A PMMC meter reads the average; on AC with a rectifier the scale assumes a sine wave.']
    ],
    order: 'Bridges & errors -> Power measurement -> Instruments -> Instrument transformers'
  },
  'Electromagnetic Fields': {
    short: 'EM Fields',
    tldr: [
      'A smaller subject, but rising recently: electrostatics and magnetostatics share most of the questions.',
      'Capacitance and dielectrics are the most-asked topics, with boundary conditions close behind.',
      'Biot-Savart, Ampere and Faraday\'s laws make up most of the rest.',
      'Questions are often conceptual with a short calculation. Learn the standard field results by heart.'
    ],
    watch: [
      ['Tangential vs normal', 'Tangential E and normal D are continuous (without surface charge). Do not swap them.'],
      ['Symmetry first', 'Use Gauss or Ampere only when the symmetry makes the field constant on the surface.'],
      ['Units and constants', 'Keep the permittivity of free space and the relative permittivity separate.']
    ],
    order: 'Electrostatics -> Capacitance & dielectrics -> Magnetostatics -> Time-varying fields'
  },
  'General Aptitude': {
    short: 'Aptitude',
    tldr: [
      '15 marks in every paper since 2010: 5 one-mark and 5 two-mark questions, the same as the other GATE papers.',
      'Verbal ability: grammar, word meaning and short passages.',
      'Quantitative aptitude: percentages, ratios, averages, counting and probability.',
      'Reasoning, data interpretation and spatial puzzles (paper folding, rotation, patterns).'
    ],
    watch: [
      ['Time', 'Aim for under 25 minutes on this section. It is the easiest 15 marks on the paper.'],
      ['Passage questions', 'Choose what the passage supports, not what is true in general.'],
      ['Spatial questions', 'Sketch the figure. Mental rotation is where most errors happen.']
    ],
    order: 'Quantitative -> Verbal -> Reasoning & data interpretation -> Spatial'
  }
}

export const CHECKLIST = [
  'Read every option of a "which is NOT / FALSE" question before marking one.',
  'MSQ and NAT have no negative marking: never leave them blank.',
  'MCQs cost a third of their marks when wrong. Guess only after removing at least one option.',
  'Draw the equivalent circuit or the phasor diagram, with every value labelled, before calculating.',
  'Convert to per-phase values (star or delta) and to a common per-unit base before combining anything.',
  'Check RMS vs peak and average vs RMS every time a waveform is involved.',
  'Write units next to every number, and keep radians and degrees apart.',
  'For op-amp and diode circuits, state your assumption (linear region, diode on/off), solve, then check it.',
  'Use the virtual calculator carefully: re-enter long expressions in parts and recheck the order of operations.',
  'Finish General Aptitude in about 25 minutes, then do the one-mark technical block.',
  'Mark long two-mark numericals and come back after the quick ones.',
  'Leave 10 minutes at the end to recheck NAT answers, signs and rounding.'
]
