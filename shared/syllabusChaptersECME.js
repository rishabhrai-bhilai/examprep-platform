// Chapters per technical subject for GATE Electronics and Communication (EC) and
// Mechanical Engineering (ME), used for their topic papers. `topics` are the
// branch question bank's topic tags that belong to the chapter. General Aptitude
// is shared with CS (SYLLABUS_CHAPTERS) and Engineering Mathematics with EE
// (SYLLABUS_CHAPTERS_EE), with the few extra tags these banks use added here.
// A question belongs to the chapter of its main topic (or, failing that, of its
// first tag that maps to a chapter), so chapters never share a question.

export const EXTRA_TOPICS = {
  'General Aptitude': { 'Quantitative Aptitude': ['Compound Interest', 'Cones', 'Pipes Cistern', 'Currency Notes', 'Number Theory'], 'Verbal Ability': ['Noun Verb Adjective'] },
  'Engineering Mathematics': { 'Linear Algebra': ['Basis'], 'Probability & Statistics': ['Normal Distribution', 'Cumulative Distribution Function', 'Bayes Theorem'] }
}

export const SYLLABUS_CHAPTERS_EC = {
  'Networks, Signals and Systems': [
    { name: 'Network Analysis & Theorems', topics: ['Nodal and Mesh Analysis', 'Thevenin and Norton', 'Network Theorems', 'Maximum Power Transfer', 'Superposition'] },
    { name: 'Transients & AC Circuits', topics: ['Transient Response', 'Sinusoidal Steady State', 'Resonance', 'RLC Circuits', 'Laplace Analysis of Circuits'] },
    { name: 'Two-Port Networks & Network Functions', topics: ['Two Port Networks', 'Network Functions'] },
    { name: 'Signals & LTI Systems', topics: ['LTI Systems', 'Convolution', 'Causality and Stability', 'Continuous Time Signals', 'Discrete Time Signals'] },
    { name: 'Fourier Analysis & Sampling', topics: ['Fourier Transform', 'Sampling Theorem', 'Fourier Series', 'DFT and FFT', 'DTFT', 'Frequency Response'] },
    { name: 'Laplace & Z Transforms', topics: ['Z Transform', 'Laplace Transform', 'Digital Filters'] }
  ],
  'Electronic Devices': [
    { name: 'Semiconductor Physics', topics: ['Drift and Diffusion', 'Intrinsic and Extrinsic Semiconductors', 'Generation and Recombination', 'Energy Bands', 'Carrier Transport'] },
    { name: 'PN Junctions & Optoelectronics', topics: ['PN Junction', 'LED and Photodiode', 'Solar Cell', 'Zener Diode'] },
    { name: 'BJT, MOS Devices & Fabrication', topics: ['MOSFET', 'BJT', 'MOS Capacitor', 'CMOS', 'Integrated Circuit Fabrication'] }
  ],
  'Analog Circuits': [
    { name: 'Diode Circuits & Regulators', topics: ['Diode Circuits', 'Clippers and Clampers', 'Rectifiers', 'Voltage Regulators'] },
    { name: 'Transistor Amplifiers', topics: ['Single Stage Amplifiers', 'BJT Biasing', 'MOSFET Biasing', 'Small Signal Models', 'Current Mirrors', 'Frequency Response of Amplifiers', 'Multistage Amplifiers', 'Differential Amplifiers'] },
    { name: 'Op-Amps, Feedback & Oscillators', topics: ['Op Amp Applications', 'Active Filters', 'Feedback Amplifiers', 'Operational Amplifiers', 'Oscillators', '555 Timer'] }
  ],
  'Control Systems': [
    { name: 'Modelling & Time Response', topics: ['Block Diagrams', 'Signal Flow Graphs', 'Transfer Function', 'Time Response', 'Steady State Error'] },
    { name: 'Stability & Root Locus', topics: ['Routh Hurwitz', 'Root Locus'] },
    { name: 'Frequency Response & Compensators', topics: ['Nyquist Plot', 'Bode Plot', 'Compensators', 'Gain and Phase Margin', 'PID Controllers', 'Polar Plot'] },
    { name: 'State Space Analysis', topics: ['State Space Analysis', 'Controllability and Observability'] }
  ],
  'Digital Circuits': [
    { name: 'Number Systems & Logic Gates', topics: ['Logic Gates', 'K Map Minimization', 'Boolean Algebra', 'Number Systems', 'Logic Families', 'CMOS Logic'] },
    { name: 'Combinational Circuits', topics: ['Multiplexers', 'Adders and Subtractors', 'Combinational Circuits', 'Decoders and Encoders'] },
    { name: 'Sequential Circuits', topics: ['Counters', 'Latches and Flip Flops', 'Finite State Machines', 'Shift Registers', 'Sequential Circuits'] },
    { name: 'Data Converters, Memories & Microprocessors', topics: ['Microprocessors', 'ADC and DAC', 'Semiconductor Memories'] }
  ],
  Electromagnetics: [
    { name: 'Static Fields & Maxwell Equations', topics: ['Electrostatics', 'Magnetostatics', 'Maxwell Equations', 'Vector Analysis'] },
    { name: 'Plane Waves', topics: ['Reflection and Refraction', 'Polarization', 'Plane Waves', 'Poynting Vector', 'Wave Equation', 'Skin Depth'] },
    { name: 'Transmission Lines', topics: ['Transmission Lines', 'Smith Chart', 'Impedance Matching', 'Standing Waves'] },
    { name: 'Waveguides & Antennas', topics: ['Waveguides', 'Antennas', 'Antenna Arrays'] }
  ],
  Communications: [
    { name: 'Analog Modulation', topics: ['Amplitude Modulation', 'Frequency Modulation', 'Phase Modulation', 'Superheterodyne Receivers'] },
    { name: 'Random Processes & Noise', topics: ['Autocorrelation and PSD', 'Random Processes', 'Noise'] },
    { name: 'Digital Communication', topics: ['Probability of Error', 'ASK FSK PSK', 'Matched Filter', 'QAM', 'Line Coding', 'Multiple Access'] },
    { name: 'Sampling, Quantization & PCM', topics: ['Sampling and Quantization', 'PCM', 'Delta Modulation'] },
    { name: 'Information Theory & Coding', topics: ['Entropy', 'Channel Capacity', 'Error Control Coding', 'Information Theory', 'Source Coding'] }
  ]
}

export const SYLLABUS_CHAPTERS_ME = {
  'Engineering Mechanics': [
    { name: 'Statics', topics: ['Trusses', 'Equilibrium', 'Friction', 'Free Body Diagrams', 'Centroid and Moment of Inertia'] },
    { name: 'Dynamics', topics: ['Rigid Body Dynamics', 'Collisions', 'Kinematics of Particles', 'Work and Energy', 'Kinetics of Particles'] }
  ],
  'Strength of Materials': [
    { name: 'Stress, Strain & Elastic Constants', topics: ['Stress and Strain', 'Elastic Constants', 'Thermal Stress', 'Strain Energy'] },
    { name: 'Beams', topics: ['Deflection of Beams', 'Shear Force and Bending Moment', 'Bending Stress', 'Shear Stress in Beams'] },
    { name: 'Torsion, Columns & Cylinders', topics: ['Torsion', 'Columns and Buckling', 'Thin Cylinders', 'Thick Cylinders'] },
    { name: 'Complex Stresses', topics: ['Principal Stresses', 'Mohr Circle', 'Combined Stresses'] }
  ],
  'Theory of Machines': [
    { name: 'Mechanisms & Kinematics', topics: ['Velocity and Acceleration Analysis', 'Mechanisms', 'Cams'] },
    { name: 'Gears, Flywheels & Balancing', topics: ['Flywheel', 'Gear Trains', 'Gears', 'Gyroscope', 'Governors', 'Balancing'] },
    { name: 'Vibrations', topics: ['Free Vibration', 'Damped Vibration', 'Forced Vibration', 'Resonance', 'Critical Speed of Shafts'] }
  ],
  'Machine Design': [
    { name: 'Failure Theories & Fatigue', topics: ['Fatigue', 'Static Failure Theories', 'Endurance Limit'] },
    { name: 'Joints', topics: ['Bolted Joints', 'Riveted Joints', 'Welded Joints', 'Keys and Couplings'] },
    { name: 'Machine Elements', topics: ['Brakes', 'Rolling Bearings', 'Springs', 'Spur Gears Design', 'Shafts', 'Clutches', 'Sliding Bearings'] }
  ],
  'Fluid Mechanics': [
    { name: 'Fluid Properties & Statics', topics: ['Buoyancy', 'Fluid Statics', 'Manometry', 'Fluid Properties'] },
    { name: 'Kinematics & Bernoulli', topics: ['Fluid Kinematics', 'Bernoulli Equation', 'Continuity Equation', 'Momentum Equation', 'Flow Measurement'] },
    { name: 'Viscous & Pipe Flow', topics: ['Laminar Flow in Pipes', 'Boundary Layer', 'Pipe Flow Losses', 'Viscous Flow', 'Turbulent Flow', 'Dimensional Analysis'] },
    { name: 'Turbomachinery', topics: ['Turbines', 'Turbomachinery', 'Pumps'] }
  ],
  'Heat Transfer': [
    { name: 'Conduction', topics: ['Conduction', 'Thermal Resistance', 'Fins', 'Lumped Capacitance', 'Unsteady Conduction'] },
    { name: 'Convection', topics: ['Forced Convection', 'Dimensionless Numbers', 'Convection', 'Natural Convection'] },
    { name: 'Radiation', topics: ['Radiation', 'View Factor', 'Black Body Radiation'] },
    { name: 'Heat Exchangers', topics: ['Effectiveness NTU', 'LMTD', 'Heat Exchangers'] }
  ],
  Thermodynamics: [
    { name: 'Laws & Properties', topics: ['First Law', 'Ideal Gas', 'Properties of Pure Substances'] },
    { name: 'Second Law & Entropy', topics: ['Entropy', 'Second Law', 'Availability and Exergy', 'Carnot Cycle'] },
    { name: 'Power Cycles', topics: ['Rankine Cycle', 'Brayton Cycle', 'Otto Cycle', 'Diesel Cycle', 'IC Engines', 'Steam Turbines', 'Compressors'] },
    { name: 'Refrigeration & Psychrometry', topics: ['Psychrometry', 'Refrigeration Cycles'] }
  ],
  'Manufacturing Engineering': [
    { name: 'Casting & Welding', topics: ['Casting', 'Welding', 'Brazing and Soldering'] },
    { name: 'Machining', topics: ['Machining', 'Tool Life', 'Cutting Forces', 'Machine Tools', 'Grinding'] },
    { name: 'Metal Forming', topics: ['Rolling', 'Metal Forming', 'Sheet Metal Working', 'Extrusion and Drawing', 'Forging', 'Powder Metallurgy'] },
    { name: 'Non-Traditional Machining, CNC & CIM', topics: ['Non Traditional Machining', 'CNC', 'Computer Integrated Manufacturing', 'Additive Manufacturing'] },
    { name: 'Metrology & Materials', topics: ['Metrology', 'Limits Fits and Tolerances', 'Engineering Materials', 'Phase Diagrams', 'Heat Treatment'] }
  ],
  'Industrial Engineering': [
    { name: 'Forecasting & Inventory', topics: ['Forecasting', 'EOQ', 'Inventory Control', 'Material Requirement Planning', 'Production Planning'] },
    { name: 'Operations Research', topics: ['Linear Programming', 'Simplex Method', 'Transportation Problem', 'Assignment Problem', 'Queuing Theory'] },
    { name: 'Project Management & Scheduling', topics: ['PERT and CPM', 'Scheduling', 'Network Analysis', 'Break Even Analysis', 'Quality Control', 'Facility Layout'] }
  ]
}
