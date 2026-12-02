import db from "./db.js";
export {
  getAllProjects,
  getProjectsByOrganizationId,
  getUpcomingProjects,
  getProjectDetails,
  createProject,
  updateProject,
  addVolunteer,
  removeVolunteer,
  getVolunteerProjects,
  isUserVolunteering,
};

const getAllProjects = async () => {
  const query = `
        SELECT
            p.project_id,
            p.title,
            p.description,
            p.location,
            p.project_date,
            o.name AS organization_name,
            TO_CHAR(p.project_date, 'FMMonth DD, YYYY') AS formatted_date
        FROM public.project p
        JOIN public.organization o
            ON p.organization_id = o.organization_id
        ORDER BY p.project_date;
    `;

  const result = await db.query(query);

  return result.rows;
};

const getProjectsByOrganizationId = async (organizationId) => {
  const query = `
      SELECT
        project_id,
        organization_id,
        title,
        description,
        location,
        project_date
      FROM project
      WHERE organization_id = $1
      ORDER BY project_date;
    `;

  const queryParams = [organizationId];
  const result = await db.query(query, queryParams);

  return result.rows;
};

//Upcoming Projects
const getUpcomingProjects = async (number_of_projects) => {
  const query = `
        SELECT
            p.project_id,
            p.title,
            p.description,
            p.project_date AS date,
            p.location,
            p.organization_id,
            o.name AS organization_name
        FROM public.project p
        JOIN public.organization o
            ON p.organization_id = o.organization_id
        WHERE p.project_date >= CURRENT_DATE
        ORDER BY p.project_date ASC
        LIMIT $1
    `;

  const result = await db.query(query, [number_of_projects]);

  return result.rows;
};

const getProjectDetails = async (id) => {
  const query = `
        SELECT
            p.project_id,
            p.title,
            p.description,
            p.project_date AS date,
            p.location,
            p.organization_id,
            o.name AS organization_name
        FROM public.project p
        JOIN public.organization o
            ON p.organization_id = o.organization_id
        WHERE p.project_id = $1
    `;

  const result = await db.query(query, [id]);

  return result.rows[0];
};

//Create Projects
const createProject = async (
  title,
  description,
  location,
  date,
  organization_id,
) => {
  const query = `
    INSERT INTO public.project (title, description, location, project_date, organization_id)
    VALUES ($1, $2, $3, $4, $5)
    RETURNING project_id;
  `;

  const queryParams = [title, description, location, date, organization_id];
  const result = await db.query(query, queryParams);

  if (result.rows.length === 0) {
    throw new Error("Failed to create project");
  }

  if (process.env.ENABLE_SQL_LOGGING === "true") {
    console.log("Created new project with ID:", result.rows[0].project_id);
  }

  return result.rows[0].project_id;
};

// Update an existing service project
const updateProject = async (
  projectId,
  title,
  description,
  location,
  date,
  organizationId,
) => {
  const query = `
    UPDATE public.project
    SET
      title = $1,
      description = $2,
      location = $3,
      project_date = $4,
      organization_id = $5
    WHERE project_id = $6
    RETURNING project_id;
  `;

  const queryParams = [
    title,
    description,
    location,
    date,
    organizationId,
    projectId,
  ];

  const result = await db.query(query, queryParams);

  if (result.rows.length === 0) {
    throw new Error("Project not found");
  }

  return result.rows[0].project_id;
};


// ========================================
// Volunteer Functions
// ========================================

// Add a user as a volunteer for a project
const addVolunteer = async (userId, projectId) => {
  const query = `
    INSERT INTO public.project_volunteer (user_id, project_id)
    VALUES ($1, $2)
    ON CONFLICT (user_id, project_id) DO NOTHING
    RETURNING user_id;
  `;

  const result = await db.query(query, [userId, projectId]);

  return result.rowCount > 0;
};

// Remove a user from a project's volunteer list
const removeVolunteer = async (userId, projectId) => {
  const query = `
    DELETE FROM public.project_volunteer
    WHERE user_id = $1
      AND project_id = $2
    RETURNING user_id;
  `;

  const result = await db.query(query, [userId, projectId]);

  return result.rowCount > 0;
};

// Get all projects a particular user has volunteered for
const getVolunteerProjects = async (userId) => {
  const query = `
    SELECT
      p.project_id,
      p.title,
      p.description,
      p.location,
      p.project_date,
      o.name AS organization_name,
      TO_CHAR(p.project_date, 'FMMonth DD, YYYY') AS formatted_date,
      pv.volunteer_date
    FROM public.project_volunteer pv
    JOIN public.project p
      ON pv.project_id = p.project_id
    JOIN public.organization o
      ON p.organization_id = o.organization_id
    WHERE pv.user_id = $1
    ORDER BY p.project_date ASC;
  `;

  const result = await db.query(query, [userId]);

  return result.rows;
};

// Check whether a user has volunteered for a particular project
const isUserVolunteering = async (userId, projectId) => {
  const query = `
    SELECT 1
    FROM public.project_volunteer
    WHERE user_id = $1
      AND project_id = $2;
  `;

  const result = await db.query(query, [userId, projectId]);

  return result.rowCount > 0;
};