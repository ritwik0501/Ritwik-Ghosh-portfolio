// All page text lives here. Edit this file to update the site.
export const profile = {
  name: 'Ritwik Ghosh',
  title: 'Full Stack Developer',
  tagline: 'Turning ideas into full-stack reality — one clean build at a time.',
  availability: 'Available to Work Together',
  bio: 'I’m a passionate Full Stack Engineer who enjoys building projects from scratch and learning by doing. I’m deeply interested in system architecture and continuously improving my skills in backend, real-time communication, and DevOps practices.',
  location: 'West Bengal, India',
  email: 'gritwik5843@gmail.com',
  phone: '8436193372',
  phoneIntl: '918436193372',
  avatar: 'https://avatars.githubusercontent.com/u/101004929?v=4',
  resume: 'https://drive.google.com/file/d/13Xb9uk9GknSoqRxR6DIbWtCV9-yHH5nK/view?usp=drivesdk',
  github: 'https://github.com/ritwik0501',
  linkedin: 'https://www.linkedin.com/in/ritwik-ghosh-b038172b3',
}

export const stats = [
  ['1+', 'Years Experience'],
  ['10+', 'Projects Completed'],
  ['1', 'Happy Client'],
  ['22', 'Repositories'], // updated live from GitHub; this is the fallback
]

export const skills = {
  Frontend: [['React', 75], ['Tailwind CSS', 85], ['JavaScript', 91]],
  Backend: [['Node.js', 90], ['Python', 85], ['Express.js', 88], ['REST APIs', 92]],
  Database: [['MongoDB', 85], ['Firebase', 78], ['MySQL', 90]],
  Tools: [['Git', 95], ['Docker', 85], ['AWS', 80], ['Vercel', 90], ['Figma', 75], ['Postman', 90]],
}

export const projects = [
  {
    model: 'chat',
    category: 'Web App',
    title: 'Chat App',
    description: 'A real-time chat application built using React on the client side and Node.js with Socket.IO on the server side. It supports one-to-one and room-based messaging, allowing users to join custom rooms and exchange messages instantly. Implements Socket.IO for bi-directional communication and React hooks like useMemo and useEffect for performance and lifecycle management.',
    tech: ['React', 'Tailwind CSS', 'Socket.io', 'MongoDB'],
    code: 'https://github.com/ritwik0501/Chat-App',
  },
  {
    model: 'courses',
    category: 'Full Stack',
    title: 'Course Listing Website',
    description: 'A responsive web application built using React and Node.js that allows users to browse, search, and enroll in a variety of courses. The platform features course categorization, filtering, and detailed course pages, with backend APIs handling course data, enrollment logic, and user management. Designed with scalability and modern UI principles.',
    tech: ['React', 'Node.js', 'MongoDB', 'Express'],
    // Add `code: '<repository link>'` here to show a View Code button.
  },
  {
    model: 'ticket',
    category: 'Backend',
    title: 'Ticket Booking REST API',
    description: 'Designed a Ticket Booking REST API using Node.js, ensuring data integrity with ACID-compliant transactions for safe and concurrent seat reservations.',
    tech: ['Node', 'Express.js', 'Sequelize', 'Sass'],
    code: 'https://github.com/ritwik0501/Booking-Service-API',
  },
]
