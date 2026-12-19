// Chapters per technical subject for GATE Civil (CE) and Data Science & AI (DA),
// used to plan their original full mocks, sectionals and topic tests
// (scripts/plan-ee-originals.mjs) and to group their past-paper questions into
// chapters for the Global PYQ topic papers (scripts/generate-pyq-global.mjs).
// Each chapter carries its own weight `w` (its rough share of its subject in
// recent GATE papers) and `important` marks the chapters that get two topic
// tests instead of one. `topics` are names from src/data/topics_<branch>.json.

export const SYLLABUS_CHAPTERS_CE = {
  'Solid Mechanics': [
    { name: 'Stress, Strain & Elastic Constants', w: 3, important: true, topics: ['Stress and Strain', 'Elastic Constants', 'Strain Energy', 'Thin Cylinders', 'Engineering Mechanics', 'Equilibrium', 'Friction', 'Centroid and Moment of Inertia'] },
    { name: 'Bending, Shear & Deflection', w: 4, important: true, topics: ['Shear Force and Bending Moment', 'Bending Stress', 'Shear Stress in Beams', 'Deflection of Beams'] },
    { name: 'Torsion, Columns & Principal Stresses', w: 3, topics: ['Torsion', 'Columns and Buckling', 'Principal Stresses', 'Mohr Circle'] }
  ],
  'Structural Analysis': [
    { name: 'Determinacy, Trusses, Arches & Cables', w: 3, topics: ['Determinacy and Stability', 'Trusses', 'Arches', 'Cables'] },
    { name: 'Indeterminate Structures', w: 4, important: true, topics: ['Indeterminate Structures', 'Force Method', 'Displacement Method', 'Slope Deflection Method', 'Moment Distribution Method', 'Energy Methods'] },
    { name: 'Influence Lines, Matrix Methods & Plastic Analysis', w: 3, topics: ['Influence Lines', 'Moving Loads', 'Matrix Methods', 'Plastic Analysis'] }
  ],
  'Concrete Structures': [
    { name: 'Flexural Design of RC Members', w: 5, important: true, topics: ['Working Stress Method', 'Limit State Method', 'Singly Reinforced Beams', 'Doubly Reinforced Beams', 'Flanged Beams', 'Concrete Mix Design'] },
    { name: 'Shear, Bond, Columns, Slabs & Prestressed Concrete', w: 5, topics: ['Shear Design', 'Bond and Anchorage', 'Columns', 'Slabs', 'Footings', 'Prestressed Concrete', 'Loss of Prestress'] }
  ],
  'Steel Structures': [
    { name: 'Connections & Tension Members', w: 5, topics: ['Bolted Connections', 'Welded Connections', 'Eccentric Connections', 'Tension Members'] },
    { name: 'Compression Members, Beams & Plastic Design', w: 5, topics: ['Compression Members', 'Column Bases', 'Beams', 'Plate Girders', 'Plastic Design'] }
  ],
  'Construction Materials and Management': [
    { name: 'Construction Materials', w: 5, topics: ['Cement', 'Concrete', 'Aggregates', 'Bricks', 'Steel', 'Timber'] },
    { name: 'Construction Management', w: 5, topics: ['PERT and CPM', 'Project Planning', 'Cost Estimation', 'Quantity Surveying', 'Construction Equipment'] }
  ],
  'Geotechnical Engineering': [
    { name: 'Soil Properties & Classification', w: 3, important: true, topics: ['Soil Formation', 'Phase Relationships', 'Index Properties', 'Soil Classification', 'Compaction'] },
    { name: 'Permeability, Seepage & Effective Stress', w: 2, important: true, topics: ['Permeability', 'Seepage and Flow Nets', 'Effective Stress', 'Stress Distribution'] },
    { name: 'Consolidation & Shear Strength', w: 3, important: true, topics: ['Consolidation', 'Shear Strength', 'Settlement'] },
    { name: 'Foundations, Earth Pressure & Slopes', w: 3, important: true, topics: ['Bearing Capacity', 'Shallow Foundations', 'Pile Foundations', 'Earth Pressure Theories', 'Slope Stability', 'Subsurface Exploration'] }
  ],
  'Fluid Mechanics and Hydraulics': [
    { name: 'Fluid Properties, Statics & Kinematics', w: 3, topics: ['Fluid Properties', 'Fluid Statics', 'Buoyancy', 'Fluid Kinematics', 'Bernoulli Equation', 'Momentum Equation', 'Flow Measurement', 'Dimensional Analysis'] },
    { name: 'Pipe Flow & Boundary Layers', w: 3, important: true, topics: ['Laminar Flow', 'Turbulent Flow', 'Pipe Flow', 'Boundary Layer'] },
    { name: 'Open Channel Flow & Hydraulic Machines', w: 4, important: true, topics: ['Open Channel Flow', 'Specific Energy', 'Hydraulic Jump', 'Gradually Varied Flow', 'Pumps and Turbines'] }
  ],
  'Hydrology and Irrigation': [
    { name: 'Hydrology', w: 6, important: true, topics: ['Hydrologic Cycle', 'Precipitation', 'Evaporation', 'Infiltration', 'Runoff', 'Unit Hydrograph', 'Flood Routing', 'Reservoir Capacity', 'Groundwater Hydrology', 'Well Hydraulics'] },
    { name: 'Irrigation Engineering', w: 4, topics: ['Crop Water Requirement', 'Duty and Delta', 'Canal Design', 'Hydraulic Structures', 'Water Logging'] }
  ],
  'Environmental Engineering': [
    { name: 'Water Supply & Treatment', w: 4, important: true, topics: ['Water Demand', 'Water Quality', 'Water Treatment', 'Sedimentation', 'Coagulation and Flocculation', 'Filtration', 'Disinfection', 'Water Distribution'] },
    { name: 'Wastewater Engineering', w: 4, important: true, topics: ['Wastewater Characteristics', 'BOD and COD', 'Sewer Design', 'Primary Treatment', 'Activated Sludge Process', 'Trickling Filters', 'Sludge Treatment'] },
    { name: 'Air, Noise & Solid Waste', w: 2, topics: ['Air Pollution', 'Noise Pollution', 'Solid Waste Management'] }
  ],
  'Transportation Engineering': [
    { name: 'Highway Geometric Design', w: 4, important: true, topics: ['Highway Geometric Design', 'Sight Distance', 'Superelevation', 'Horizontal Curves', 'Vertical Curves'] },
    { name: 'Pavement Materials & Design', w: 3, topics: ['Highway Materials', 'Bitumen', 'Flexible Pavement Design', 'Rigid Pavement Design'] },
    { name: 'Traffic Engineering', w: 3, important: true, topics: ['Traffic Characteristics', 'Traffic Flow Theory', 'Traffic Signals', 'Intersection Design', 'Highway Capacity', 'Railway Engineering', 'Airport Engineering'] }
  ],
  'Geomatics Engineering': [
    { name: 'Surveying & Levelling', w: 5, topics: ['Chain Surveying', 'Compass Surveying', 'Levelling', 'Theodolite', 'Traversing', 'Contouring', 'Tacheometry', 'Errors and Adjustments', 'Total Station'] },
    { name: 'Curves, Photogrammetry, Remote Sensing & GIS', w: 5, topics: ['Curves in Surveying', 'Photogrammetry', 'Remote Sensing', 'GPS', 'GIS'] }
  ]
}

// Engineering Mathematics chapters (from the EE list) that get two topic tests
// for CE; Complex Variables is not in the CE syllabus
export const CE_MATH_IMPORTANT = ['Linear Algebra', 'Calculus', 'Differential Equations & Transforms', 'Probability & Statistics']
export const CE_MATH_SKIP = ['Complex Variables']

export const SYLLABUS_CHAPTERS_DA = {
  'Probability and Statistics': [
    { name: 'Probability & Counting', w: 3, important: true, topics: ['Counting', 'Axioms of Probability', 'Conditional Probability', 'Bayes Theorem', 'Independence'] },
    { name: 'Random Variables & Distributions', w: 4, important: true, topics: ['Random Variables', 'Discrete Distributions', 'Continuous Distributions', 'Normal Distribution', 'Expectation and Variance', 'Joint Distributions', 'Correlation and Covariance', 'Central Limit Theorem'] },
    { name: 'Statistics & Hypothesis Testing', w: 3, important: true, topics: ['Descriptive Statistics', 'Sampling Distributions', 'Confidence Intervals', 'Hypothesis Testing', 'z-Test and t-Test', 'Chi-Squared Test'] }
  ],
  'Linear Algebra': [
    { name: 'Matrices, Linear Systems & Vector Spaces', w: 5, important: true, topics: ['Vector Spaces', 'Subspaces', 'Linear Independence', 'Matrices', 'Determinants', 'Rank', 'Systems of Linear Equations', 'Gaussian Elimination'] },
    { name: 'Eigenvalues, Projections & Decompositions', w: 5, important: true, topics: ['Eigenvalues and Eigenvectors', 'Orthogonality', 'Projection Matrices', 'Quadratic Forms', 'LU Decomposition', 'Singular Value Decomposition'] }
  ],
  'Calculus and Optimization': [
    { name: 'Limits, Continuity & Series', w: 4, topics: ['Functions of a Single Variable', 'Limits', 'Continuity', 'Differentiability', 'Taylor Series', 'Integration'] },
    { name: 'Optimization', w: 6, important: true, topics: ['Maxima and Minima', 'Single Variable Optimization'] }
  ],
  'Programming, Data Structures and Algorithms': [
    { name: 'Python & Linear Data Structures', w: 4, important: true, topics: ['Python Programming', 'Recursion', 'Stacks', 'Queues', 'Linked Lists'] },
    { name: 'Trees, Heaps & Hashing', w: 3, topics: ['Trees', 'Binary Search Trees', 'Hash Tables', 'Heaps'] },
    { name: 'Searching, Sorting & Graph Algorithms', w: 3, important: true, topics: ['Linear Search', 'Binary Search', 'Sorting Algorithms', 'Divide and Conquer', 'Graph Theory', 'Graph Traversal', 'Shortest Paths', 'Time Complexity'] }
  ],
  'Database Management and Warehousing': [
    { name: 'Relational Model, Algebra & SQL', w: 5, important: true, topics: ['ER Model', 'Relational Model', 'Relational Algebra', 'Tuple Calculus', 'SQL', 'Integrity Constraints'] },
    { name: 'Normalization, Files & Indexing', w: 3, topics: ['Normal Forms', 'File Organization', 'Indexing'] },
    { name: 'Data Transformation & Warehousing', w: 2, topics: ['Data Types', 'Data Transformation', 'Data Warehouse Modelling', 'Multidimensional Schemas', 'Concept Hierarchies', 'Measures'] }
  ],
  'Machine Learning': [
    { name: 'Regression', w: 2, important: true, topics: ['Linear Regression', 'Ridge Regression'] },
    { name: 'Classification Models', w: 3, important: true, topics: ['Logistic Regression', 'k-Nearest Neighbours', 'Naive Bayes', 'Linear Discriminant Analysis', 'Support Vector Machines', 'Decision Trees'] },
    { name: 'Model Evaluation & Neural Networks', w: 2, topics: ['Bias-Variance Trade-off', 'Cross Validation', 'Neural Networks', 'Multi-layer Perceptron'] },
    { name: 'Unsupervised Learning', w: 3, important: true, topics: ['Clustering', 'k-Means', 'Hierarchical Clustering', 'Principal Component Analysis', 'Dimensionality Reduction'] }
  ],
  'Artificial Intelligence': [
    { name: 'Search', w: 4, important: true, topics: ['Uninformed Search', 'Informed Search', 'Adversarial Search'] },
    { name: 'Logic', w: 3, important: true, topics: ['Propositional Logic', 'Predicate Logic'] },
    { name: 'Reasoning under Uncertainty', w: 3, topics: ['Reasoning under Uncertainty', 'Conditional Independence', 'Bayesian Networks', 'Exact Inference', 'Variable Elimination', 'Approximate Inference', 'Sampling Methods'] }
  ]
}
