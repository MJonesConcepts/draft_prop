// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

/**
 * @title DraftsAndPropositions
 * @notice A decentralized voting system where drafts can become propositions
 * @dev Drafts need 5 yeas to become propositions. Promoted propositions start at 5 yeas.
 *      Admin is on-chain and can vote infinitely (intentionally centralized moderation power).
 */
contract DraftsAndPropositions {
    // ============ Constants ============
    uint256 public constant PROMOTION_THRESHOLD = 5;

   // ============ Admin ============
address public admin;

modifier onlyAdmin() {
    require(msg.sender == admin, "Not admin");
    _;
}

constructor(address admin_) {
    require(admin_ != address(0), "Zero admin");
    admin = admin_;
    emit AdminChanged(address(0), admin_);
}

function setAdmin(address newAdmin) external onlyAdmin {
    require(newAdmin != address(0), "Zero address");
    address old = admin;
    admin = newAdmin;
    emit AdminChanged(old, newAdmin);
}

    // ============ Structs ============
    struct Draft {
        uint256 id;
        address author;
        string content;
        uint256 yeas;
        uint256 nays;
        uint256 createdAt;
        bool promoted; // true if converted to proposition
        uint256 propId; // 0 if not promoted, otherwise the proposition ID
    }

    struct Proposition {
        uint256 id;
        uint256 sourceDraftId; // 0 if created directly by admin
        address author;
        string content;
        uint256 yeas;
        uint256 nays;
        uint256 createdAt;
        bool active;
    }

    // ============ State Variables ============
    uint256 private _draftIdCounter;
    uint256 private _propIdCounter;

    mapping(uint256 => Draft) public drafts;
    mapping(uint256 => Proposition) public propositions;

    // Track which addresses have voted on which drafts/props (normal users)
    mapping(uint256 => mapping(address => bool)) public hasVotedOnDraft;
    mapping(uint256 => mapping(address => bool)) public hasVotedOnProp;

    // Arrays for enumeration
    uint256[] private _draftIds;
    uint256[] private _propIds;

    // ============ Events ============
    event AdminChanged(address indexed oldAdmin, address indexed newAdmin);

    event DraftCreated(uint256 indexed draftId, address indexed author, string content, uint256 timestamp);
    event DraftVoted(uint256 indexed draftId, address indexed voter, bool isYea, uint256 newYeas, uint256 newNays);
    event DraftPromoted(uint256 indexed draftId, uint256 indexed propId, uint256 timestamp);
    event DraftDeleted(uint256 indexed draftId, address indexed author);

    event PropositionCreated(
        uint256 indexed propId,
        uint256 indexed sourceDraftId,
        address indexed author,
        string content,
        uint256 timestamp
    );

    event PropositionVoted(uint256 indexed propId, address indexed voter, bool isYea, uint256 newYeas, uint256 newNays);
    event PropositionDeleted(uint256 indexed propId, address indexed author);

    // ============ Modifiers ============
    modifier draftExists(uint256 draftId) {
        require(drafts[draftId].createdAt != 0, "Draft does not exist");
        _;
    }

    modifier propExists(uint256 propId) {
        require(propositions[propId].createdAt != 0, "Proposition does not exist");
        require(propositions[propId].active, "Proposition is not active");
        _;
    }

    modifier onlyDraftAuthor(uint256 draftId) {
        require(drafts[draftId].author == msg.sender, "Not the draft author");
        _;
    }

    modifier onlyPropAuthor(uint256 propId) {
        require(propositions[propId].author == msg.sender, "Not the proposition author");
        _;
    }


    // ============ Draft Functions ============
    function createDraft(string calldata content) external returns (uint256) {
        require(bytes(content).length > 0, "Content cannot be empty");
        require(bytes(content).length <= 2000, "Content too long");

        _draftIdCounter++;
        uint256 newDraftId = _draftIdCounter;

        drafts[newDraftId] = Draft({
            id: newDraftId,
            author: msg.sender,
            content: content,
            yeas: 0,
            nays: 0,
            createdAt: block.timestamp,
            promoted: false,
            propId: 0
        });

        _draftIds.push(newDraftId);

        emit DraftCreated(newDraftId, msg.sender, content, block.timestamp);

        return newDraftId;
    }

    function yeaDraft(uint256 draftId) external draftExists(draftId) {
        require(!drafts[draftId].promoted, "Draft already promoted");

        // Admin can vote infinitely (no hasVoted restriction)
        if (msg.sender != admin) {
            require(!hasVotedOnDraft[draftId][msg.sender], "Already voted on this draft");
            hasVotedOnDraft[draftId][msg.sender] = true;
        }

        drafts[draftId].yeas++;

        emit DraftVoted(draftId, msg.sender, true, drafts[draftId].yeas, drafts[draftId].nays);

        // Check for promotion
        if (drafts[draftId].yeas >= PROMOTION_THRESHOLD && !drafts[draftId].promoted) {
            _promoteDraft(draftId);
        }
    }

    function nayDraft(uint256 draftId) external draftExists(draftId) {
        require(!drafts[draftId].promoted, "Draft already promoted");

        // Admin can vote infinitely (no hasVoted restriction)
        if (msg.sender != admin) {
            require(!hasVotedOnDraft[draftId][msg.sender], "Already voted on this draft");
            hasVotedOnDraft[draftId][msg.sender] = true;
        }

        drafts[draftId].nays++;

        emit DraftVoted(draftId, msg.sender, false, drafts[draftId].yeas, drafts[draftId].nays);
    }

    function deleteDraft(uint256 draftId) external draftExists(draftId) onlyDraftAuthor(draftId) {
        // If draft was promoted, also deactivate the proposition
        if (drafts[draftId].promoted && drafts[draftId].propId != 0) {
            propositions[drafts[draftId].propId].active = false;
        }

        delete drafts[draftId];

        emit DraftDeleted(draftId, msg.sender);
    }

    // ============ Internal Functions ============
    function _promoteDraft(uint256 draftId) internal {
        _propIdCounter++;
        uint256 newPropId = _propIdCounter;

        Draft storage draft = drafts[draftId];

        propositions[newPropId] = Proposition({
            id: newPropId,
            sourceDraftId: draftId,
            author: draft.author,
            content: draft.content,
            yeas: 0,
            nays: 0,
            createdAt: block.timestamp,
            active: true
        });

        draft.promoted = true;
        draft.propId = newPropId;

        _propIds.push(newPropId);

        emit DraftPromoted(draftId, newPropId, block.timestamp);
        emit PropositionCreated(newPropId, draftId, draft.author, draft.content, block.timestamp);
    }

    // ============ Proposition Functions ============

    /**
     * @notice Admin can create a proposition directly (matches your UI calling createProposition)
     * @param content Proposition text
     * @return propId new proposition id
     */
    function createProposition(string calldata content) external onlyAdmin returns (uint256 propId) {
        require(bytes(content).length > 0, "Content cannot be empty");
        require(bytes(content).length <= 2000, "Content too long");

        _propIdCounter++;
        uint256 newPropId = _propIdCounter;

        propositions[newPropId] = Proposition({
            id: newPropId,
            sourceDraftId: 0, // created directly by admin
            author: msg.sender,
            content: content,
            yeas: 0,
            nays: 0,
            createdAt: block.timestamp,
            active: true
        });

        _propIds.push(newPropId);

        emit PropositionCreated(newPropId, 0, msg.sender, content, block.timestamp);

        return newPropId;
    }

    function yeaProp(uint256 propId) external propExists(propId) {
        // Admin can vote infinitely (no hasVoted restriction)
        if (msg.sender != admin) {
            require(!hasVotedOnProp[propId][msg.sender], "Already voted on this proposition");
            hasVotedOnProp[propId][msg.sender] = true;
        }

        propositions[propId].yeas++;

        emit PropositionVoted(propId, msg.sender, true, propositions[propId].yeas, propositions[propId].nays);
    }

    function nayProp(uint256 propId) external propExists(propId) {
        // Admin can vote infinitely (no hasVoted restriction)
        if (msg.sender != admin) {
            require(!hasVotedOnProp[propId][msg.sender], "Already voted on this proposition");
            hasVotedOnProp[propId][msg.sender] = true;
        }

        propositions[propId].nays++;

        emit PropositionVoted(propId, msg.sender, false, propositions[propId].yeas, propositions[propId].nays);
    }

    function deleteProp(uint256 propId) external propExists(propId) onlyPropAuthor(propId) {
        propositions[propId].active = false;

        // Update source draft (only if it exists and was actually sourced)
        uint256 sourceDraftId = propositions[propId].sourceDraftId;
        if (sourceDraftId != 0 && drafts[sourceDraftId].createdAt != 0) {
            drafts[sourceDraftId].propId = 0;
            drafts[sourceDraftId].promoted = false;
        }

        emit PropositionDeleted(propId, msg.sender);
    }

    // ============ View Functions ============
    function getAllDraftIds() external view returns (uint256[] memory) {
        return _draftIds;
    }

    function getAllPropIds() external view returns (uint256[] memory) {
        return _propIds;
    }

    function getDraft(uint256 draftId)
        external
        view
        returns (
            uint256 id,
            address author,
            string memory content,
            uint256 yeas,
            uint256 nays,
            uint256 createdAt,
            bool promoted,
            uint256 propId
        )
    {
        Draft storage d = drafts[draftId];
        return (d.id, d.author, d.content, d.yeas, d.nays, d.createdAt, d.promoted, d.propId);
    }

    function getProp(uint256 propId)
        external
        view
        returns (
            uint256 id,
            uint256 sourceDraftId,
            address author,
            string memory content,
            uint256 yeas,
            uint256 nays,
            uint256 createdAt,
            bool active
        )
    {
        Proposition storage p = propositions[propId];
        return (p.id, p.sourceDraftId, p.author, p.content, p.yeas, p.nays, p.createdAt, p.active);
    }

    function hasVotedDraft(uint256 draftId, address voter) external view returns (bool) {
        return hasVotedOnDraft[draftId][voter];
    }

    function hasVotedProp(uint256 propId, address voter) external view returns (bool) {
    return hasVotedOnProp[propId][voter];
}


    function getCounts() external view returns (uint256 totalDrafts, uint256 totalProps) {
        return (_draftIdCounter, _propIdCounter);
    }
}
