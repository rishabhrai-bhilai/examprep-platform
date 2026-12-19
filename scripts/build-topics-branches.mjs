// Builds src/data/topics_ec.json, topics_me.json and topics_ce.json, the
// subject/topic lists for GATE Electronics & Communication (EC), Mechanical (ME)
// and Civil (CE), following the official GATE syllabi. General Aptitude and
// Engineering Mathematics are taken from the EE list (src/data/topics_ee.json),
// with a few maths topics these branches need added.
//
//   node scripts/build-topics-branches.mjs

import fs from 'fs'
import path from 'path'
import { fileURLToPath } from 'url'

const root = path.join(path.dirname(fileURLToPath(import.meta.url)), '..')
const EE_TOPICS = JSON.parse(fs.readFileSync(path.join(root, 'src', 'data', 'topics_ee.json'), 'utf8'))
const eeList = name => EE_TOPICS.find(s => s.subject === name).topics
const sorted = list => [...new Set(list)].sort((a, b) => a.localeCompare(b))

const MATHS_ADD = {
  EC: ['Fourier Transform', 'Z Transform'],
  ME: ['Fourier Transform', 'Finite Difference Method'],
  CE: ['Finite Difference Method', 'Sampling Theorem'],
  DA: null // no Engineering Mathematics subject
}

const BRANCHES = {
  EC: {
    'Networks, Signals and Systems': [
      'Network Theorems', 'Nodal and Mesh Analysis', 'Thevenin and Norton', 'Superposition', 'Maximum Power Transfer',
      'Transient Response', 'RLC Circuits', 'Sinusoidal Steady State', 'Resonance', 'Two Port Networks',
      'Network Functions', 'Laplace Analysis of Circuits', 'Continuous Time Signals', 'Discrete Time Signals',
      'LTI Systems', 'Convolution', 'Fourier Series', 'Fourier Transform', 'Laplace Transform', 'Z Transform', 'DTFT',
      'DFT and FFT', 'Sampling Theorem', 'Causality and Stability', 'Frequency Response', 'Digital Filters'
    ],
    'Electronic Devices': [
      'Energy Bands', 'Intrinsic and Extrinsic Semiconductors', 'Carrier Transport', 'Drift and Diffusion',
      'Generation and Recombination', 'PN Junction', 'Zener Diode', 'BJT', 'MOSFET', 'MOS Capacitor',
      'LED and Photodiode', 'Solar Cell', 'Integrated Circuit Fabrication', 'CMOS'
    ],
    'Analog Circuits': [
      'Diode Circuits', 'Rectifiers', 'Clippers and Clampers', 'BJT Biasing', 'MOSFET Biasing', 'Small Signal Models',
      'Single Stage Amplifiers', 'Multistage Amplifiers', 'Differential Amplifiers', 'Current Mirrors',
      'Frequency Response of Amplifiers', 'Feedback Amplifiers', 'Operational Amplifiers', 'Op Amp Applications',
      'Active Filters', 'Oscillators', 'Power Amplifiers', 'Voltage Regulators', '555 Timer'
    ],
    'Digital Circuits': [
      'Number Systems', 'Boolean Algebra', 'Logic Gates', 'K Map Minimization', 'Combinational Circuits',
      'Multiplexers', 'Decoders and Encoders', 'Adders and Subtractors', 'Latches and Flip Flops', 'Counters',
      'Shift Registers', 'Finite State Machines', 'Sequential Circuits', 'Logic Families', 'CMOS Logic',
      'ADC and DAC', 'Semiconductor Memories', 'Microprocessors', 'Data Path and Control'
    ],
    'Control Systems': [
      'Block Diagrams', 'Signal Flow Graphs', 'Transfer Function', 'Time Response', 'Steady State Error',
      'Routh Hurwitz', 'Root Locus', 'Bode Plot', 'Nyquist Plot', 'Polar Plot', 'Gain and Phase Margin',
      'Compensators', 'PID Controllers', 'State Space Analysis', 'Controllability and Observability'
    ],
    Communications: [
      'Random Processes', 'Autocorrelation and PSD', 'Noise', 'Amplitude Modulation', 'Frequency Modulation',
      'Phase Modulation', 'Superheterodyne Receivers', 'Sampling and Quantization', 'PCM', 'Delta Modulation',
      'Line Coding', 'ASK FSK PSK', 'QAM', 'Matched Filter', 'Probability of Error', 'Information Theory',
      'Entropy', 'Channel Capacity', 'Source Coding', 'Error Control Coding', 'OFDM', 'Multiple Access'
    ],
    Electromagnetics: [
      'Vector Analysis', 'Electrostatics', 'Magnetostatics', 'Maxwell Equations', 'Wave Equation',
      'Plane Waves', 'Poynting Vector', 'Reflection and Refraction', 'Polarization', 'Skin Depth',
      'Transmission Lines', 'Smith Chart', 'Impedance Matching', 'Standing Waves', 'Waveguides',
      'Antennas', 'Antenna Arrays', 'Radiation'
    ]
  },
  ME: {
    'Engineering Mechanics': [
      'Free Body Diagrams', 'Equilibrium', 'Trusses', 'Frames', 'Friction', 'Virtual Work', 'Kinematics of Particles',
      'Kinetics of Particles', 'Rigid Body Dynamics', 'Impulse and Momentum', 'Work and Energy', 'Collisions',
      'Centroid and Moment of Inertia'
    ],
    'Strength of Materials': [
      'Stress and Strain', 'Elastic Constants', 'Mohr Circle', 'Principal Stresses', 'Shear Force and Bending Moment',
      'Bending Stress', 'Shear Stress in Beams', 'Deflection of Beams', 'Torsion', 'Columns and Buckling',
      'Thin Cylinders', 'Thick Cylinders', 'Strain Energy', 'Thermal Stress', 'Combined Stresses'
    ],
    'Theory of Machines': [
      'Mechanisms', 'Velocity and Acceleration Analysis', 'Cams', 'Gears', 'Gear Trains', 'Flywheel',
      'Governors', 'Balancing', 'Gyroscope', 'Free Vibration', 'Damped Vibration', 'Forced Vibration',
      'Critical Speed of Shafts', 'Resonance'
    ],
    'Machine Design': [
      'Static Failure Theories', 'Fatigue', 'Endurance Limit', 'Joints', 'Bolted Joints', 'Welded Joints',
      'Riveted Joints', 'Shafts', 'Keys and Couplings', 'Spur Gears Design', 'Rolling Bearings',
      'Sliding Bearings', 'Brakes', 'Clutches', 'Springs', 'Belt Drives'
    ],
    'Fluid Mechanics': [
      'Fluid Properties', 'Fluid Statics', 'Manometry', 'Buoyancy', 'Fluid Kinematics', 'Continuity Equation',
      'Bernoulli Equation', 'Momentum Equation', 'Viscous Flow', 'Laminar Flow in Pipes', 'Turbulent Flow',
      'Pipe Flow Losses', 'Boundary Layer', 'Dimensional Analysis', 'Flow Measurement', 'Turbomachinery',
      'Pumps', 'Turbines'
    ],
    'Heat Transfer': [
      'Conduction', 'Thermal Resistance', 'Fins', 'Unsteady Conduction', 'Lumped Capacitance', 'Convection',
      'Forced Convection', 'Natural Convection', 'Dimensionless Numbers', 'Radiation', 'Black Body Radiation',
      'View Factor', 'Heat Exchangers', 'LMTD', 'Effectiveness NTU'
    ],
    Thermodynamics: [
      'Thermodynamic Systems', 'Properties of Pure Substances', 'Ideal Gas', 'First Law', 'Second Law', 'Entropy',
      'Availability and Exergy', 'Carnot Cycle', 'Rankine Cycle', 'Otto Cycle', 'Diesel Cycle', 'Dual Cycle',
      'Brayton Cycle', 'Refrigeration Cycles', 'Psychrometry', 'Air Conditioning', 'IC Engines', 'Compressors',
      'Steam Turbines'
    ],
    'Manufacturing Engineering': [
      'Engineering Materials', 'Heat Treatment', 'Phase Diagrams', 'Casting', 'Metal Forming', 'Rolling',
      'Forging', 'Extrusion and Drawing', 'Sheet Metal Working', 'Welding', 'Brazing and Soldering',
      'Powder Metallurgy', 'Machining', 'Tool Life', 'Cutting Forces', 'Machine Tools', 'Grinding',
      'Non Traditional Machining', 'Jigs and Fixtures', 'Metrology', 'Limits Fits and Tolerances',
      'Computer Integrated Manufacturing', 'CNC', 'Additive Manufacturing'
    ],
    'Industrial Engineering': [
      'Forecasting', 'Production Planning', 'Scheduling', 'Inventory Control', 'EOQ', 'Material Requirement Planning',
      'Linear Programming', 'Simplex Method', 'Transportation Problem', 'Assignment Problem', 'Network Analysis',
      'PERT and CPM', 'Queuing Theory', 'Work Study', 'Quality Control', 'Control Charts', 'Reliability',
      'Facility Layout', 'Break Even Analysis'
    ]
  },
  CE: {
    'Solid Mechanics': [
      'Engineering Mechanics', 'Equilibrium', 'Friction', 'Stress and Strain', 'Elastic Constants', 'Mohr Circle',
      'Principal Stresses', 'Shear Force and Bending Moment', 'Bending Stress', 'Shear Stress in Beams',
      'Deflection of Beams', 'Torsion', 'Columns and Buckling', 'Thin Cylinders', 'Strain Energy',
      'Centroid and Moment of Inertia'
    ],
    'Structural Analysis': [
      'Determinacy and Stability', 'Trusses', 'Arches', 'Cables', 'Influence Lines', 'Moving Loads',
      'Slope Deflection Method', 'Moment Distribution Method', 'Force Method', 'Displacement Method',
      'Matrix Methods', 'Energy Methods', 'Plastic Analysis', 'Indeterminate Structures'
    ],
    'Concrete Structures': [
      'Working Stress Method', 'Limit State Method', 'Singly Reinforced Beams', 'Doubly Reinforced Beams',
      'Flanged Beams', 'Shear Design', 'Bond and Anchorage', 'Slabs', 'Columns', 'Footings', 'Prestressed Concrete',
      'Loss of Prestress', 'Concrete Mix Design'
    ],
    'Steel Structures': [
      'Tension Members', 'Compression Members', 'Beams', 'Plate Girders', 'Bolted Connections',
      'Welded Connections', 'Column Bases', 'Plastic Design', 'Eccentric Connections'
    ],
    'Construction Materials and Management': [
      'Cement', 'Concrete', 'Aggregates', 'Bricks', 'Timber', 'Steel', 'Construction Equipment', 'Project Planning',
      'PERT and CPM', 'Cost Estimation', 'Quantity Surveying'
    ],
    'Geotechnical Engineering': [
      'Soil Formation', 'Index Properties', 'Soil Classification', 'Phase Relationships', 'Permeability',
      'Seepage and Flow Nets', 'Effective Stress', 'Compaction', 'Consolidation', 'Shear Strength',
      'Stress Distribution', 'Earth Pressure Theories', 'Slope Stability', 'Bearing Capacity', 'Shallow Foundations',
      'Settlement', 'Pile Foundations', 'Subsurface Exploration'
    ],
    'Fluid Mechanics and Hydraulics': [
      'Fluid Properties', 'Fluid Statics', 'Buoyancy', 'Fluid Kinematics', 'Bernoulli Equation',
      'Momentum Equation', 'Laminar Flow', 'Turbulent Flow', 'Pipe Flow', 'Boundary Layer', 'Dimensional Analysis',
      'Open Channel Flow', 'Specific Energy', 'Hydraulic Jump', 'Gradually Varied Flow', 'Flow Measurement',
      'Pumps and Turbines'
    ],
    'Hydrology and Irrigation': [
      'Hydrologic Cycle', 'Precipitation', 'Evaporation', 'Infiltration', 'Runoff', 'Unit Hydrograph',
      'Flood Routing', 'Reservoir Capacity', 'Groundwater Hydrology', 'Well Hydraulics', 'Crop Water Requirement',
      'Duty and Delta', 'Canal Design', 'Hydraulic Structures', 'Water Logging'
    ],
    'Environmental Engineering': [
      'Water Quality', 'Water Demand', 'Water Treatment', 'Coagulation and Flocculation', 'Sedimentation',
      'Filtration', 'Disinfection', 'Water Distribution', 'Wastewater Characteristics', 'BOD and COD',
      'Primary Treatment', 'Activated Sludge Process', 'Trickling Filters', 'Sludge Treatment', 'Sewer Design',
      'Air Pollution', 'Noise Pollution', 'Solid Waste Management'
    ],
    'Transportation Engineering': [
      'Highway Geometric Design', 'Sight Distance', 'Superelevation', 'Horizontal Curves', 'Vertical Curves',
      'Highway Materials', 'Bitumen', 'Flexible Pavement Design', 'Rigid Pavement Design', 'Traffic Characteristics',
      'Traffic Flow Theory', 'Traffic Signals', 'Intersection Design', 'Highway Capacity', 'Railway Engineering',
      'Airport Engineering'
    ],
    'Geomatics Engineering': [
      'Chain Surveying', 'Compass Surveying', 'Levelling', 'Theodolite', 'Traversing', 'Contouring',
      'Tacheometry', 'Curves in Surveying', 'Errors and Adjustments', 'Total Station', 'GPS', 'Photogrammetry',
      'Remote Sensing', 'GIS'
    ]
  },
  // Data Science & AI has no Engineering Mathematics: its maths is in the
  // first three subjects below
  DA: {
    'Probability and Statistics': [
      'Counting', 'Axioms of Probability', 'Conditional Probability', 'Bayes Theorem', 'Independence',
      'Random Variables', 'Discrete Distributions', 'Continuous Distributions', 'Normal Distribution',
      'Expectation and Variance', 'Joint Distributions', 'Correlation and Covariance', 'Central Limit Theorem',
      'Descriptive Statistics', 'Sampling Distributions', 'Confidence Intervals', 'Hypothesis Testing',
      'z-Test and t-Test', 'Chi-Squared Test'
    ],
    'Linear Algebra': [
      'Vector Spaces', 'Subspaces', 'Linear Independence', 'Matrices', 'Determinants', 'Rank',
      'Systems of Linear Equations', 'Gaussian Elimination', 'Eigenvalues and Eigenvectors', 'Orthogonality',
      'Projection Matrices', 'Quadratic Forms', 'LU Decomposition', 'Singular Value Decomposition'
    ],
    'Calculus and Optimization': [
      'Functions of a Single Variable', 'Limits', 'Continuity', 'Differentiability', 'Taylor Series',
      'Maxima and Minima', 'Single Variable Optimization', 'Integration'
    ],
    'Programming, Data Structures and Algorithms': [
      'Python Programming', 'Recursion', 'Stacks', 'Queues', 'Linked Lists', 'Trees', 'Binary Search Trees',
      'Hash Tables', 'Heaps', 'Linear Search', 'Binary Search', 'Sorting Algorithms', 'Divide and Conquer',
      'Graph Theory', 'Graph Traversal', 'Shortest Paths', 'Time Complexity'
    ],
    'Database Management and Warehousing': [
      'ER Model', 'Relational Model', 'Relational Algebra', 'Tuple Calculus', 'SQL', 'Integrity Constraints',
      'Normal Forms', 'File Organization', 'Indexing', 'Data Types', 'Data Transformation',
      'Data Warehouse Modelling', 'Multidimensional Schemas', 'Concept Hierarchies', 'Measures'
    ],
    'Machine Learning': [
      'Linear Regression', 'Ridge Regression', 'Logistic Regression', 'k-Nearest Neighbours', 'Naive Bayes',
      'Linear Discriminant Analysis', 'Support Vector Machines', 'Decision Trees', 'Bias-Variance Trade-off',
      'Cross Validation', 'Neural Networks', 'Multi-layer Perceptron', 'Clustering', 'k-Means',
      'Hierarchical Clustering', 'Principal Component Analysis', 'Dimensionality Reduction'
    ],
    'Artificial Intelligence': [
      'Uninformed Search', 'Informed Search', 'Adversarial Search', 'Propositional Logic', 'Predicate Logic',
      'Reasoning under Uncertainty', 'Conditional Independence', 'Bayesian Networks', 'Exact Inference',
      'Variable Elimination', 'Approximate Inference', 'Sampling Methods'
    ]
  }
}

for (const [branch, subjects] of Object.entries(BRANCHES)) {
  const out = [
    { subject: 'General Aptitude', topics: eeList('General Aptitude') },
    ...(MATHS_ADD[branch] ? [{ subject: 'Engineering Mathematics', topics: sorted([...eeList('Engineering Mathematics'), ...MATHS_ADD[branch]]) }] : []),
    ...Object.entries(subjects).map(([subject, topics]) => ({ subject, topics: sorted(topics) }))
  ]
  const file = path.join(root, 'src', 'data', `topics_${branch.toLowerCase()}.json`)
  fs.writeFileSync(file, JSON.stringify(out, null, 2) + '\n')
  console.log(`${branch}: ${out.map(s => `${s.subject} (${s.topics.length})`).join(', ')}`)
}
