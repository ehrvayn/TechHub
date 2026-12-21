const UsersQuery = {
  findByAuth0Id: (auth0Id: string) => {
    return {
      query: `SELECT * FROM users WHERE auth0_id = $1`,
      values: [auth0Id],
    };
  },

  create: (
    auth0Id: string,
    email: string,
    firstName: string | null,
    lastName: string | null,
    avatarUrl: string | null,
  ) => {
    return {
      query: `
        INSERT INTO users (auth0_id, email, first_name, last_name, avatar_url)
        VALUES ($1, $2, $3, $4, $5)
        RETURNING *
      `,
      values: [auth0Id, email, firstName, lastName, avatarUrl],
    };
  },

  updateNameIfMissing: (
    auth0Id: string,
    firstName: string | null,
    lastName: string | null,
  ) => {
    return {
      query: `
        UPDATE users
        SET first_name = COALESCE(NULLIF(btrim(first_name), ''), $2),
            last_name = COALESCE(NULLIF(btrim(last_name), ''), $3)
        WHERE auth0_id = $1
        RETURNING *
      `,
      values: [auth0Id, firstName, lastName],
    };
  },

  updateNames: (
    auth0Id: string,
    firstName: string | null,
    lastName: string | null,
  ) => {
    return {
      query: `
        UPDATE users
        SET first_name = $2,
            last_name = $3
        WHERE auth0_id = $1
        RETURNING *
      `,
      values: [auth0Id, firstName, lastName],
    };
  },
};

export default UsersQuery;
