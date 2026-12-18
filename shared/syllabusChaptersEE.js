// Chapters per subject for GATE Electrical Engineering (EE), used for the EE topic
// papers. `topics` are the EE question bank's topic tags that belong to the chapter.
// General Aptitude is shared with CS (see SYLLABUS_CHAPTERS).
// A question belongs to the chapter of its main topic (or, failing that, of its
// first tag that maps to a chapter), so chapters never share a question.

export const SYLLABUS_CHAPTERS_EE = {
  'Engineering Mathematics': [
    { name: 'Linear Algebra', topics: ['Eigen Value', 'Eigen Vector', 'Matrix', 'Rank of Matrix', 'Determinant', 'System of Equations', 'Orthonormality', 'Linear Algebra', 'Vector Space', 'Gaussian Elimination'] },
    { name: 'Calculus', topics: ['Maxima Minima', 'Definite Integral', 'Integration', 'Differentiation', 'Partial Derivatives', 'Area and Volume', 'Continuity and Differentiability', 'Continuity', 'Taylor Series', 'Limits', 'Mean Value Theorem', 'Functions', 'Convergence', 'Curves', 'Polynomials'] },
    { name: 'Differential Equations & Transforms', topics: ['Differential Equation', 'Partial Differential Equation', 'Laplace Transform', 'Fourier Series'] },
    { name: 'Vector Calculus', topics: ['Vector Calculus', 'Line Integral', 'Divergence', 'Gradient', 'Curl', 'Gauss Divergence Theorem', 'Green Theorem', 'Stokes Theorem', 'Surface Integral'] },
    { name: 'Complex Variables', topics: ['Complex Number', 'Complex Integration', 'Residue Theorem', 'Cauchy Integral Theorem', 'Analytic Function'] },
    { name: 'Probability & Statistics', topics: ['Probability', 'Expectation', 'Variance', 'Random Variable', 'Probability Density Function', 'Probability Distribution', 'Uniform Distribution', 'Continuous Distribution', 'Binomial Distribution', 'Poisson Distribution', 'Exponential Distribution', 'Joint Distribution', 'Conditional Probability', 'Independent Events', 'Regression', 'Correlation', 'Mean Median Mode'] },
    { name: 'Numerical Methods', topics: ['Root Finding', 'Numerical Methods', 'Numerical Integration', 'Numerical Solution of ODE', 'Number of Solutions'] }
  ],
  'Electric Circuits': [
    { name: 'Circuit Laws & Analysis', topics: ['Network Elements', 'Ideal Sources', 'Dependent Sources', 'KCL and KVL', 'Nodal Analysis', 'Mesh Analysis', 'Star Delta Transformation', 'Graph Theory of Networks'] },
    { name: 'Network Theorems', topics: ['Thevenin Theorem', 'Norton Theorem', 'Superposition Theorem', 'Maximum Power Transfer', 'Reciprocity Theorem'] },
    { name: 'Transient Analysis', topics: ['Transient Response', 'RL and RC Circuits', 'RLC Circuits', 'Laplace Analysis of Circuits'] },
    { name: 'AC Steady State & Power', topics: ['Sinusoidal Steady State', 'Phasors', 'Power and Power Factor', 'Complex Power', 'Resonance'] },
    { name: 'Three-Phase & Coupled Circuits', topics: ['Three Phase Circuits', 'Magnetically Coupled Circuits'] },
    { name: 'Two-Port Networks & Network Functions', topics: ['Two Port Networks', 'Network Functions', 'Filters'] }
  ],
  'Electromagnetic Fields': [
    { name: 'Electrostatics', topics: ['Coulomb Law', 'Electric Field Intensity', 'Electric Flux Density', 'Gauss Law', 'Divergence', 'Electric Potential', 'Electric Dipole', 'Method of Images', 'Energy in Fields'] },
    { name: 'Capacitance & Dielectrics', topics: ['Capacitance', 'Dielectrics', 'Boundary Conditions'] },
    { name: 'Magnetostatics & Induction', topics: ['Biot Savart Law', 'Ampere Law', 'Curl', 'Magnetic Flux Density', 'Lorentz Force', 'Inductance', 'Magnetic Circuits', 'Faraday Law', 'Maxwell Equations', 'Poynting Vector', 'Electromagnetic Waves', 'Transmission Lines'] }
  ],
  'Signals and Systems': [
    { name: 'Signals & LTI Systems', topics: ['Signal Classification', 'Signal Operations', 'Unit Impulse and Step', 'Energy and Power Signals', 'LTI Systems', 'System Properties', 'Causality and Stability', 'Convolution', 'Difference Equations', 'Correlation'] },
    { name: 'Fourier Analysis & Sampling', topics: ['Fourier Series', 'Fourier Transform', 'Discrete Time Fourier Transform', 'DFT and FFT', 'Frequency Response', 'Filters', 'Sampling Theorem'] },
    { name: 'Laplace & Z Transforms', topics: ['Laplace Transform', 'Z Transform'] }
  ],
  'Electrical Machines': [
    { name: 'Transformers', topics: ['Single Phase Transformer', 'Three Phase Transformer', 'Auto Transformer', 'Transformer Equivalent Circuit', 'Transformer Efficiency and Regulation', 'Transformer Tests', 'Parallel Operation of Transformers', 'Losses and Efficiency'] },
    { name: 'DC Machines', topics: ['DC Motor', 'DC Generator', 'DC Machines', 'Speed Control of DC Motor', 'Starting of DC Motor', 'Armature Reaction and Commutation', 'Electromechanical Energy Conversion'] },
    { name: 'Induction Machines', topics: ['Three Phase Induction Motor', 'Torque Slip Characteristics', 'Starting of Induction Motor', 'Speed Control of Induction Motor', 'Induction Motor Equivalent Circuit', 'Single Phase Induction Motor', 'Rotating Magnetic Field'] },
    { name: 'Synchronous Machines', topics: ['Synchronous Generator', 'Synchronous Motor', 'Power Angle Characteristics', 'Voltage Regulation of Alternator', 'Parallel Operation of Alternators', 'Special Machines'] }
  ],
  'Power Systems': [
    { name: 'Transmission, Distribution & Compensation', topics: ['Performance of Transmission Lines', 'Transmission Line Parameters', 'ABCD Parameters', 'Ferranti Effect', 'Cables', 'Insulators', 'Travelling Waves', 'Distribution Systems', 'Reactive Power Compensation', 'Power Factor Correction', 'Voltage Control', 'FACTS', 'HVDC', 'Power Generation', 'Per Unit System'] },
    { name: 'Load Flow & Economic Operation', topics: ['Load Flow', 'Bus Admittance Matrix', 'Economic Load Dispatch', 'Frequency Control'] },
    { name: 'Fault Analysis', topics: ['Symmetrical Components', 'Symmetrical Faults', 'Unsymmetrical Faults'] },
    { name: 'Power System Stability', topics: ['Power System Stability', 'Equal Area Criterion', 'Swing Equation'] },
    { name: 'Protection', topics: ['Protection', 'Relays', 'Circuit Breakers'] }
  ],
  'Control Systems': [
    { name: 'Modelling & Block Diagrams', topics: ['Transfer Function', 'Block Diagrams', 'Signal Flow Graphs', 'Mathematical Modelling', 'Feedback Principles'] },
    { name: 'Time Response & Steady-State Error', topics: ['Time Response', 'Second Order Systems', 'Steady State Error', 'PID Controllers'] },
    { name: 'Stability & Root Locus', topics: ['Stability', 'Routh Hurwitz Criterion', 'Root Locus'] },
    { name: 'Frequency Response & Compensators', topics: ['Bode Plot', 'Frequency Response', 'Nyquist Criterion', 'Gain and Phase Margin', 'Polar Plot', 'Compensators'] },
    { name: 'State Space Analysis', topics: ['State Space Analysis', 'State Transition Matrix', 'Controllability and Observability', 'Sampled Data Systems'] }
  ],
  'Electrical and Electronic Measurements': [
    { name: 'Instruments & Power Measurement', topics: ['PMMC Instruments', 'Moving Iron Instruments', 'Electrodynamometer Instruments', 'Wattmeters', 'Measurement of Power', 'Energy Meters', 'Instrument Transformers', 'Measurement of Voltage and Current'] },
    { name: 'Bridges, Errors & Electronic Instruments', topics: ['Bridges', 'Error Analysis', 'Measurement of Resistance', 'Measurement of Inductance and Capacitance', 'Oscilloscopes', 'Digital Voltmeters', 'Frequency and Phase Measurement'] }
  ],
  'Analog and Digital Electronics': [
    { name: 'Diode Circuits', topics: ['Diodes', 'Diode Circuits', 'Zener Diode', 'Rectifiers', 'Clippers and Clampers', 'Voltage Regulators'] },
    { name: 'Transistors & Amplifiers', topics: ['BJT', 'BJT Biasing', 'MOSFET', 'MOSFET Biasing', 'Small Signal Analysis', 'Amplifiers', 'Feedback Amplifiers', 'Frequency Response of Amplifiers', 'Oscillators'] },
    { name: 'Operational Amplifiers', topics: ['Operational Amplifiers', 'Op Amp Applications', 'Active Filters', 'Timers', 'ADC and DAC'] },
    { name: 'Combinational Logic', topics: ['Boolean Algebra', 'Logic Gates', 'Combinational Circuits', 'Multiplexers', 'Logic Families', 'Number Systems'] },
    { name: 'Sequential Circuits & Microprocessors', topics: ['Sequential Circuits', 'Flip Flops', 'Counters', 'Shift Registers', 'Microprocessors'] }
  ],
  'Power Electronics': [
    { name: 'Power Devices & Commutation', topics: ['Power Semiconductor Devices', 'Thyristors', 'Triggering and Commutation', 'Snubbers'] },
    { name: 'Rectifiers & AC Controllers', topics: ['Single Phase Converters', 'Three Phase Converters', 'Controlled Rectifiers', 'Diode Rectifiers', 'Dual Converters', 'AC Voltage Controllers', 'Power Factor', 'Drives'] },
    { name: 'DC-DC Converters', topics: ['DC to DC Converters', 'Buck Converter', 'Boost Converter', 'Buck Boost Converter', 'Choppers'] },
    { name: 'Inverters & Harmonics', topics: ['Inverters', 'Voltage Source Inverters', 'PWM Techniques', 'Harmonics'] }
  ]
}
