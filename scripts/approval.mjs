// Operator must obtain explicit publication authority before setting this.
if (process.env.BIOVERSE_PUBLICATION_APPROVED !== 'yes')
  throw new Error('Publication is on hold. Explicit owner approval is required.');
