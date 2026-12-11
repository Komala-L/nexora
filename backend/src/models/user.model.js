import mongoose from "mongoose"
import bcrypt from "bcryptjs"
import jwt from "jsonwebtoken";

const userSchema = new mongoose.Schema({
    name: {
        type: String,
        required: [true, "Name is required"],
        minlength: 3,
        maxlength: 40,
        trim: true,
    },
    gender: {
        type: String,
        enum: ["male", "female"],
        required: [true, "Gender is required"],
        lowercase: true,
        trim: true,
    },
    email: {
        type: String,
        required: [true, "Email is required"],
        unique: [true, "Email already exists"],
        lowercase: true,
        trim: true,
        match: [/^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/, "Please fill a valid email address"],
    },
    password: {
        type: String,
        required: [true, "Password is required"],
        minlength: 8,
        match: [
            /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[@$!%*?&^#()_\-+=])[A-Za-z\d@$!%*?&^#()_\-+=]{8,}$/,
            "Password must contain at least one uppercase letter, one lowercase letter, one number, and one special character."
        ],
        select: false,
    },
    profilePic: {
        url: {
            type: String,
            default: null,
        },
        fileId: {
            type: String,
            default: null,
        }
    },
    bio: {
        type: String,
        maxlength: 150,
        trim: true,
    },
    interests: {
        type: [{
            type: String,
            trim: true
        }],
        validate: {
            validator: function (value) {
                return value.length <= 12;
            },
            message: "A user can have a maximum of 12 interests."
        }
    },
    discoveryPreferences: {
        type: [{
            type: String,
            enum: ["friends", "professional", "learning"],
        }],
        default: [],
    },
    profileCompleted: {
        type: Boolean,
        default: false,
    },
    profileVersion: {
        type: Number,
        default: 0,
    },
    isDiscoverable: {
        type: Boolean,
        default: true,
    },
    discoveryEnabled: {
        type: Boolean,
        default: true,
    },
    notificationPreferences: {
        connectionRequests: {
            type: Boolean,
            default: true,
        },
        connectionAccepted: {
            type: Boolean,
            default: true,
        },
        connectionRejected: {
            type: Boolean,
            default: true,
        },
        messages: {
            type: Boolean,
            default: true,
        },
    },
    professional: {
        role: {
            type: String,
            maxlength: 80,
            trim: true,
        },
        company: {
            type: String,
            maxlength: 100,
            trim: true,
        },
        skills: {
            type: [String],
            validate: {
                validator: function (value) {
                    return value.length <= 15;
                },
                message: "A user can have a maximum of 15 skills.",
            },
        },
        industry: {
            type: String,
            maxlength: 80,
            trim: true,
        },
    },
    learning: {
        subjects: {
            type: [String],
            validate: {
                validator: function (value) {
                    return value.length <= 10;
                },
                message: "A user can have a maximum of 10 learning subjects.",
            },
        },
        learningGoal: {
            type: String,
            maxlength: 150,
            trim: true,
        },
    },
    location: {
        type: {
            type: String,
            enum: ["Point"],
        },
        coordinates: {
            type: [Number],
            validate: {
                validator(value) {
                    return !value || value.length === 2;
                },
                message: "Coordinates must contain longitude and latitude.",
            },
        },
    },
    locationDetails: {
        area: {
            type: String,
            trim: true,
            default: null,
        },
        city: {
            type: String,
            trim: true,
            default: null,
        },
    },
    discoveryLocation: {
        type: {
            type: String,
            enum: ["Point"],
        },
        coordinates: {
            type: [Number],
            validate: {
                validator(value) {
                    return !value || value.length === 2;
                },
                message: "Coordinates must contain longitude and latitude.",
            },
        },
    },
    accountStatus: {
        type: String,
        enum: ["active", "suspended", "banned"],
        default: "active",
        index: true,
    },
    warningCount: {
        type: Number,
        default: 0,
        min: 0,
    },
    confirmedViolationCount: {
        type: Number,
        default: 0,
        min: 0,
    },
    suspensionExpiresAt: {
        type: Date,
        default: null,
    },
    moderationHistory: [
        {
            action: {
                type: String,
                enum: [
                    "warning",
                    "final_warning",
                    "temporary_suspension",
                    "permanent_ban",
                    "suspension_expired",
                ],
                required: true,
            },
            reason: {
                type: String,
                required: true,
                maxlength: 1000,
            },
            report: {
                type: mongoose.Schema.Types.ObjectId,
                ref: "Report",
                default: null,
            },
            admin: {
                type: mongoose.Schema.Types.ObjectId,
                ref: "Admin",
                default: null,
            },
            createdAt: {
                type: Date,
                default: Date.now,
            },
            expiresAt: {
                type: Date,
                default: null,
            },
            acknowledgedAt: {
                type: Date,
                default: null,
            },
        },
    ],
    refreshToken: {
        type: String,
        default: null,
    },
    isDemoAccount: {
        type: Boolean,
        default: false,
    },
    profileEmbedding: {
        type: [Number],
        default: undefined,
        select: false,
    },
    profileEmbeddingText: {
        type: String,
        default: null,
        select: false,
    },
    lastSeenAt: {
        type: Date,
        default: null,
    },
}, {
    timestamps: true
});

userSchema.index({
    location: "2dsphere"
});

userSchema.index({
    discoveryLocation: "2dsphere",
});

userSchema.pre("save", async function () {
    if (!this.isModified("password")) {
        return;
    }

    this.password = await bcrypt.hash(
        this.password,
        Number(process.env.BCRYPT_SALT_ROUNDS)
    );
});

userSchema.methods.comparePassword = async function (password) {
    return bcrypt.compare(password, this.password);
};

userSchema.methods.generateAccessToken = function () {
    return jwt.sign(
        {_id: this._id},
        process.env.JWT_SECRET,
        {expiresIn: process.env.JWT_ACCESS_TOKEN_EXPIRY}
    );
};

userSchema.methods.generateRefreshToken = function () {
    return jwt.sign(
        {_id: this._id},
        process.env.JWT_REFRESH_SECRET,
        {expiresIn: process.env.JWT_REFRESH_TOKEN_EXPIRY}
    );
};

const User = mongoose.model('User', userSchema);
export default User;