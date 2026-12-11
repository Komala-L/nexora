import dotenv from "dotenv";
import mongoose from "mongoose";
import User from "../src/models/user.model.js";
import Connection from "../src/models/connection.model.js";
import Conversation from "../src/models/conversation.model.js";
import Message from "../src/models/message.model.js";
import { syncUserEmbedding } from "../src/services/ai.service.js";
import { generateProtectedLocation } from "../src/utils/location.utils.js";

dotenv.config();

const makePairKey = (id1, id2) => [id1.toString(), id2.toString()].sort().join(":");

const DEMO_PROFILES = [
    {
        name: "Aarav Mehta",
        gender: "male",
        email: "aarav.demo@nexora.dev",
        bio: "Backend engineer scaling Node.js microservices and exploring distributed caching.",
        interests: ["System Design", "Node.js", "PostgreSQL", "Running", "Coffee"],
        discoveryPreferences: ["professional", "learning"],
        professional: {
            role: "Backend Engineer",
            company: "Razorpay",
            skills: ["Node.js", "PostgreSQL", "Redis", "Docker", "TypeScript"],
            industry: "FinTech",
        },
        learning: {
            subjects: ["Distributed Systems", "Kafka", "Kubernetes"],
            learningGoal: "Master high-throughput system architecture for senior roles.",
        },
        coords: [77.6408, 12.9784],
        area: "Indiranagar",
    },
    {
        name: "Ananya Rao",
        gender: "female",
        email: "ananya.demo@nexora.dev",
        bio: "Applied AI developer building RAG pipelines, LLM evals, and clean React UIs.",
        interests: ["Generative AI", "Python", "Hackathons", "Design", "Badminton"],
        discoveryPreferences: ["professional", "learning", "friends"],
        professional: {
            role: "AI Engineer",
            company: "Sarvam AI",
            skills: ["Python", "FastAPI", "LangGraph", "React.js", "Vector Search"],
            industry: "Artificial Intelligence",
        },
        learning: {
            subjects: ["Multimodal Agents", "Model Evaluation"],
            learningGoal: "Ship production-grade agentic workflows with reliable telemetry.",
        },
        coords: [77.6245, 12.9352],
        area: "Koramangala",
    },
    {
        name: "Rohan Kulkarni",
        gender: "male",
        email: "rohan.demo@nexora.dev",
        bio: "Final-year CS student grinding C++ DSA and building full-stack MERN projects.",
        interests: ["DSA", "C++", "Open Source", "Chess", "Tech Meetups"],
        discoveryPreferences: ["learning", "friends"],
        professional: {
            role: "SDE Intern",
            company: "Postman",
            skills: ["C++", "JavaScript", "React.js", "MongoDB", "Express.js"],
            industry: "Developer Tools",
        },
        learning: {
            subjects: ["Dynamic Programming", "System Design", "Graph Algorithms"],
            learningGoal: "Crack 2027 product company SDE interviews with study partners.",
        },
        coords: [77.5838, 12.9308],
        area: "Jayanagar",
    },
    {
        name: "Diya Nair",
        gender: "female",
        email: "diya.demo@nexora.dev",
        bio: "Frontend architect obsessed with React performance, TypeScript, and 3D web.",
        interests: ["UI Engineering", "Three.js", "Photography", "Startups"],
        discoveryPreferences: ["professional", "friends"],
        professional: {
            role: "UI Engineer",
            company: "Atlassian",
            skills: ["React.js", "TypeScript", "Tailwind CSS", "GraphQL", "Three.js"],
            industry: "SaaS",
        },
        learning: {
            subjects: ["WebGL", "Design Systems", "Accessibility"],
            learningGoal: "Build silky 60fps interactive interfaces and mentor juniors.",
        },
        coords: [77.6387, 12.9121],
        area: "HSR Layout",
    },
    {
        name: "Karthik Gowda",
        gender: "male",
        email: "karthik.demo@nexora.dev",
        bio: "Cybersecurity analyst & CTF player focused on API security and Zero Trust.",
        interests: ["Cybersecurity", "CTF", "Linux", "Cloud Security", "Trekking"],
        discoveryPreferences: ["professional", "learning"],
        professional: {
            role: "Security Engineer",
            company: "Rubrik",
            skills: ["Python", "Networking", "OWASP", "Docker", "AWS"],
            industry: "Cybersecurity",
        },
        learning: {
            subjects: ["Cloud Penetration Testing", "Kubernetes Security"],
            learningGoal: "Lead weekend CTF teams in Bengaluru and automate API audits.",
        },
        coords: [77.5197, 12.9141],
        area: "Rajarajeshwari Nagar",
    },
    {
        name: "Sneha Deshmukh",
        gender: "female",
        email: "sneha.demo@nexora.dev",
        bio: "Product designer partnering with indie hackers to ship dark-mode AI tools.",
        interests: ["Product Design", "Figma", "AI Tools", "Indie Hacking", "Books"],
        discoveryPreferences: ["friends", "professional"],
        professional: {
            role: "Product Designer",
            company: "CRED",
            skills: ["Figma", "Prototyping", "Design Systems", "UX Research"],
            industry: "FinTech",
        },
        learning: {
            subjects: ["React.js", "Tailwind CSS", "Framer Motion"],
            learningGoal: "Code my own interactive prototypes alongside full-stack builders.",
        },
        coords: [77.6101, 12.9166],
        area: "BTM Layout",
    },
    {
        name: "Vikramaditya Joshi",
        gender: "male",
        email: "vikram.demo@nexora.dev",
        bio: "DevOps & Cloud engineer automating CI/CD, Docker stacks, and observability.",
        interests: ["DevOps", "Docker", "Kubernetes", "Cycling", "Podcasts"],
        discoveryPreferences: ["professional", "learning"],
        professional: {
            role: "Site Reliability Engineer",
            company: "Swiggy",
            skills: ["Docker", "Kubernetes", "Terraform", "Linux", "Go"],
            industry: "Consumer Tech",
        },
        learning: {
            subjects: ["eBPF", "LLM Observability", "OpenTelemetry"],
            learningGoal: "Build resilient multi-region infrastructure with zero downtime.",
        },
        coords: [77.6974, 12.9592],
        area: "Marathahalli",
    },
    {
        name: "Meera Krishnan",
        gender: "female",
        email: "meera.demo@nexora.dev",
        bio: "Data engineer turning messy event streams into clean PostgreSQL analytics.",
        interests: ["SQL", "Data Engineering", "Python", "Filter Coffee", "Music"],
        discoveryPreferences: ["professional", "learning", "friends"],
        professional: {
            role: "Data Engineer",
            company: "PhonePe",
            skills: ["PostgreSQL", "Python", "SQL", "Apache Spark", "Airflow"],
            industry: "FinTech",
        },
        learning: {
            subjects: ["pgvector", "Streaming Analytics", "DB Internals"],
            learningGoal: "Combine real-time SQL warehouses with semantic AI search.",
        },
        coords: [77.5671, 12.9416],
        area: "Basavanagudi",
    },
    {
        name: "Siddharth Verma",
        gender: "male",
        email: "siddharth.demo@nexora.dev",
        bio: "Full-stack founder building collaborative SaaS tools with Next.js & Socket.IO.",
        interests: ["Startups", "SaaS", "WebSockets", "Cricket", "Tech Writing"],
        discoveryPreferences: ["professional", "friends"],
        professional: {
            role: "Founding Engineer",
            company: "OrbitLabs",
            skills: ["TypeScript", "Node.js", "Socket.IO", "MongoDB", "React.js"],
            industry: "SaaS",
        },
        learning: {
            subjects: ["AI Agents", "Product Growth"],
            learningGoal: "Connect with driven engineers in Bengaluru for weekend builds.",
        },
        coords: [77.6019, 12.9719],
        area: "MG Road",
    },
    {
        name: "Nisha Patel",
        gender: "female",
        email: "nisha.demo@nexora.dev",
        bio: "BCA & MCA mentor helping students transition into backend engineering.",
        interests: ["Mentoring", "Backend", "Java", "Spring Boot", "Cooking"],
        discoveryPreferences: ["learning", "professional"],
        professional: {
            role: "Senior Software Engineer",
            company: "Cisco",
            skills: ["Java", "Spring Boot", "REST APIs", "PostgreSQL", "Docker"],
            industry: "Networking",
        },
        learning: {
            subjects: ["GenAI Integration", "Microservices Security"],
            learningGoal: "Host small study circles on API design and interview prep.",
        },
        coords: [77.6412, 12.9611],
        area: "Domlur",
    },
    {
        name: "Arjun Shetty",
        gender: "male",
        email: "arjun.demo@nexora.dev",
        bio: "Computer Vision & Robotics enthusiast working with YOLOv11 and edge AI.",
        interests: ["Computer Vision", "PyTorch", "Robotics", "Gaming", "Movies"],
        discoveryPreferences: ["learning", "friends"],
        professional: {
            role: "ML Engineer",
            company: "Ola Electric",
            skills: ["Python", "PyTorch", "OpenCV", "C++", "FastAPI"],
            industry: "Automotive AI",
        },
        learning: {
            subjects: ["Vision-Language Models", "WebRTC Streaming"],
            learningGoal: "Build real-time multimodal demos with fellow AI engineers.",
        },
        coords: [77.6092, 12.9279],
        area: "Koramangala 4th Block",
    },
    {
        name: "Pooja Hegde",
        gender: "female",
        email: "pooja.demo@nexora.dev",
        bio: "Mobile & web developer exploring Flutter, React, and local dev communities.",
        interests: ["React.js", "Flutter", "Hackathons", "Sketching", "Travel"],
        discoveryPreferences: ["friends", "learning"],
        professional: {
            role: "Software Developer",
            company: "Zoho",
            skills: ["React.js", "JavaScript", "Flutter", "Node.js", "Git"],
            industry: "SaaS",
        },
        learning: {
            subjects: ["TypeScript", "Testing", "System Design"],
            learningGoal: "Find hackathon teammates around Bengaluru for weekend sprints.",
        },
        coords: [77.5565, 12.9718],
        area: "Rajajinagar",
    },
];

const upsertUser = async ({
    email,
    password,
    name,
    gender,
    bio,
    interests,
    discoveryPreferences,
    professional,
    learning,
    coords,
    area,
    isDemoAccount = true,
}) => {
    const existing = await User.findOne({ email });
    if (existing) return existing;

    const protectedCoords = generateProtectedLocation(coords[0], coords[1]);

    return User.create({
        name,
        gender,
        email,
        password,
        bio,
        interests,
        discoveryPreferences,
        professional,
        learning,
        location: { type: "Point", coordinates: coords },
        discoveryLocation: { type: "Point", coordinates: protectedCoords },
        locationDetails: { area, city: "Bengaluru" },
        profileCompleted: true,
        profileVersion: 1,
        isDiscoverable: true,
        discoveryEnabled: true,
        isDemoAccount,
    });
};

const seedDemoData = async () => {
    try {
        await mongoose.connect(process.env.MONGODB_URI);
        console.log("Connected to MongoDB for demo seeding...");

        const demoUserEmail = (process.env.DEMO_USER_EMAIL || "demo.user@nexora.dev").toLowerCase();
        const demoUserPassword = process.env.DEMO_USER_PASSWORD || "NexoraDemo@2026";

        // 1. Seed Primary Demo User
        const demoUser = await upsertUser({
            name: "Kavya Sharma (Demo)",
            gender: "female",
            email: demoUserEmail,
            password: demoUserPassword,
            bio: "Full-Stack & AI developer in Bengaluru building real-time MERN & Python apps.",
            interests: ["System Design", "Node.js", "Generative AI", "Hackathons", "Coffee"],
            discoveryPreferences: ["professional", "learning", "friends"],
            professional: {
                role: "Full-Stack Developer",
                company: "Nexora Demo Workspace",
                skills: ["Node.js", "React.js", "TypeScript", "MongoDB", "Docker", "Python"],
                industry: "Software Engineering",
            },
            learning: {
                subjects: ["System Design", "AI Agents", "PostgreSQL"],
                learningGoal: "Collaborate with Bengaluru builders on AI-native full-stack products.",
            },
            coords: [77.5946, 12.9716],
            area: "Bengaluru Central",
            isDemoAccount: true,
        });

        // 2. Seed 12 Bengaluru Orbit Profiles
        const seededPeers = [];
        for (const profile of DEMO_PROFILES) {
            const peer = await upsertUser({
                ...profile,
                password: demoUserPassword,
                isDemoAccount: true,
            });
            seededPeers.push(peer);
        }

        // 3. Create 2 Accepted Connections + Conversations with Starter Messages
        for (const [peerIdx, introText, replyText] of [
            [
                0,
                "Hey! Saw we're both digging into Node.js microservices and System Design around Bengaluru.",
                "Hey Kavya! Definitely—working on Redis caching patterns this week. Would love to swap notes!",
            ],
            [
                1,
                "Hi Ananya! Loved your work on RAG pipelines and LLM evals. Are you attending any AI meetups in Koramangala?",
                "Yes! There's a builder meetup this Saturday. Happy to share the details if you'd like to join.",
            ],
        ]) {
            const peer = seededPeers[peerIdx];
            const pairKey = makePairKey(demoUser._id, peer._id);

            await Connection.findOneAndUpdate(
                { pairKey },
                {
                    $setOnInsert: {
                        requester: demoUser._id,
                        recipient: peer._id,
                        pairKey,
                        status: "accepted",
                    },
                },
                { upsert: true, new: true }
            );

            let conversation = await Conversation.findOne({ pairKey });
            if (!conversation) {
                conversation = await Conversation.create({
                    participants: [demoUser._id, peer._id],
                    pairKey,
                    lastMessageAt: new Date(),
                });

                await Message.create([
                    {
                        conversation: conversation._id,
                        sender: demoUser._id,
                        type: "text",
                        content: introText,
                    },
                    {
                        conversation: conversation._id,
                        sender: peer._id,
                        type: "text",
                        content: replyText,
                    },
                ]);
            }
        }

        // 4. Create 2 Pending Incoming Requests so the Requests badge is active
        for (const peerIdx of [2, 3]) {
            const peer = seededPeers[peerIdx];
            const pairKey = makePairKey(peer._id, demoUser._id);
            await Connection.findOneAndUpdate(
                { pairKey },
                {
                    $setOnInsert: {
                        requester: peer._id,
                        recipient: demoUser._id,
                        pairKey,
                        status: "pending",
                    },
                },
                { upsert: true, new: true }
            );
        }

        // 5. Generate semantic embeddings for demo profiles
        const allDemoUsers = [demoUser, ...seededPeers];
        let embeddedCount = 0;
        for (const u of allDemoUsers) {
            const didEmbed = await syncUserEmbedding(u._id);
            if (didEmbed) embeddedCount += 1;
        }
        console.log(`- Embeddings synced: ${embeddedCount}/${allDemoUsers.length}`);
        
        console.log("Demo sandbox seeded successfully!");
        console.log(`- Demo User: ${demoUserEmail}`);
        console.log(`- Peers:     ${seededPeers.length} Bengaluru profiles`);
    } catch (error) {
        console.error("Failed to seed demo data:", error.message);
        process.exitCode = 1;
    } finally {
        await mongoose.disconnect();
    }
};

seedDemoData();