const { expect } = require("chai");
const { ethers } = require("hardhat");

describe("DraftsAndPropositions", function () {
  let contract;
  let owner;
  let addr1;
  let addr2;
  let addr3;
  let addr4;
  let addr5;

  beforeEach(async function () {
    [owner, addr1, addr2, addr3, addr4, addr5] = await ethers.getSigners();
    
    const DraftsAndPropositions = await ethers.getContractFactory("DraftsAndPropositions");
    contract = await DraftsAndPropositions.deploy();
    await contract.waitForDeployment();
  });

  describe("Draft Creation", function () {
    it("Should create a draft with correct data", async function () {
      const content = "This is my first draft";
      
      await expect(contract.createDraft(content))
        .to.emit(contract, "DraftCreated")
        .withArgs(1, owner.address, content, await getTimestamp());

      const draft = await contract.getDraft(1);
      expect(draft.content).to.equal(content);
      expect(draft.author).to.equal(owner.address);
      expect(draft.yeas).to.equal(0);
      expect(draft.nays).to.equal(0);
      expect(draft.promoted).to.equal(false);
    });

    it("Should reject empty content", async function () {
      await expect(contract.createDraft(""))
        .to.be.revertedWith("Content cannot be empty");
    });

    it("Should increment draft IDs", async function () {
      await contract.createDraft("Draft 1");
      await contract.createDraft("Draft 2");
      
      const ids = await contract.getAllDraftIds();
      expect(ids.length).to.equal(2);
      expect(ids[0]).to.equal(1);
      expect(ids[1]).to.equal(2);
    });
  });

  describe("Draft Voting", function () {
    beforeEach(async function () {
      await contract.createDraft("Test draft");
    });

    it("Should allow yea vote", async function () {
      await expect(contract.connect(addr1).yeaDraft(1))
        .to.emit(contract, "DraftVoted")
        .withArgs(1, addr1.address, true, 1, 0);

      const draft = await contract.getDraft(1);
      expect(draft.yeas).to.equal(1);
    });

    it("Should allow nay vote", async function () {
      await expect(contract.connect(addr1).nayDraft(1))
        .to.emit(contract, "DraftVoted")
        .withArgs(1, addr1.address, false, 0, 1);

      const draft = await contract.getDraft(1);
      expect(draft.nays).to.equal(1);
    });

    it("Should prevent double voting", async function () {
      await contract.connect(addr1).yeaDraft(1);
      
      await expect(contract.connect(addr1).yeaDraft(1))
        .to.be.revertedWith("Already voted on this draft");
      
      await expect(contract.connect(addr1).nayDraft(1))
        .to.be.revertedWith("Already voted on this draft");
    });

    it("Should track who voted", async function () {
      await contract.connect(addr1).yeaDraft(1);
      
      expect(await contract.hasVotedDraft(1, addr1.address)).to.equal(true);
      expect(await contract.hasVotedDraft(1, addr2.address)).to.equal(false);
    });
  });

  describe("Draft Promotion", function () {
    beforeEach(async function () {
      await contract.createDraft("Promotable draft");
    });

    it("Should promote draft to proposition at 5 yeas", async function () {
      // Vote with 4 different addresses
      await contract.connect(addr1).yeaDraft(1);
      await contract.connect(addr2).yeaDraft(1);
      await contract.connect(addr3).yeaDraft(1);
      await contract.connect(addr4).yeaDraft(1);

      // Verify not yet promoted
      let draft = await contract.getDraft(1);
      expect(draft.promoted).to.equal(false);

      // 5th vote should trigger promotion
      await expect(contract.connect(addr5).yeaDraft(1))
        .to.emit(contract, "DraftPromoted")
        .withArgs(1, 1, await getTimestamp())
        .and.to.emit(contract, "PropositionCreated");

      // Verify promoted
      draft = await contract.getDraft(1);
      expect(draft.promoted).to.equal(true);
      expect(draft.propId).to.equal(1);
    });

    it("Should create proposition with 5 yeas", async function () {
      await contract.connect(addr1).yeaDraft(1);
      await contract.connect(addr2).yeaDraft(1);
      await contract.connect(addr3).yeaDraft(1);
      await contract.connect(addr4).yeaDraft(1);
      await contract.connect(addr5).yeaDraft(1);

      const prop = await contract.getProp(1);
      expect(prop.yeas).to.equal(5);
      expect(prop.nays).to.equal(0);
      expect(prop.content).to.equal("Promotable draft");
      expect(prop.author).to.equal(owner.address);
    });

    it("Should prevent voting on promoted draft", async function () {
      await contract.connect(addr1).yeaDraft(1);
      await contract.connect(addr2).yeaDraft(1);
      await contract.connect(addr3).yeaDraft(1);
      await contract.connect(addr4).yeaDraft(1);
      await contract.connect(addr5).yeaDraft(1);

      await expect(contract.yeaDraft(1))
        .to.be.revertedWith("Draft already promoted");
    });
  });

  describe("Proposition Voting", function () {
    beforeEach(async function () {
      await contract.createDraft("Test draft");
      await contract.connect(addr1).yeaDraft(1);
      await contract.connect(addr2).yeaDraft(1);
      await contract.connect(addr3).yeaDraft(1);
      await contract.connect(addr4).yeaDraft(1);
      await contract.connect(addr5).yeaDraft(1);
    });

    it("Should allow yea vote on proposition", async function () {
      await expect(contract.yeaProp(1))
        .to.emit(contract, "PropositionVoted")
        .withArgs(1, owner.address, true, 6, 0);

      const prop = await contract.getProp(1);
      expect(prop.yeas).to.equal(6);
    });

    it("Should allow nay vote on proposition", async function () {
      await expect(contract.nayProp(1))
        .to.emit(contract, "PropositionVoted")
        .withArgs(1, owner.address, false, 5, 1);

      const prop = await contract.getProp(1);
      expect(prop.nays).to.equal(1);
    });

    it("Should prevent double voting on proposition", async function () {
      await contract.yeaProp(1);
      
      await expect(contract.yeaProp(1))
        .to.be.revertedWith("Already voted on this proposition");
    });
  });

  describe("Deletion", function () {
    it("Should allow author to delete draft", async function () {
      await contract.createDraft("Deletable draft");
      
      await expect(contract.deleteDraft(1))
        .to.emit(contract, "DraftDeleted")
        .withArgs(1, owner.address);

      const draft = await contract.getDraft(1);
      expect(draft.createdAt).to.equal(0);
    });

    it("Should prevent non-author from deleting draft", async function () {
      await contract.createDraft("Protected draft");
      
      await expect(contract.connect(addr1).deleteDraft(1))
        .to.be.revertedWith("Not the draft author");
    });

    it("Should allow author to delete proposition", async function () {
      await contract.createDraft("Test draft");
      await contract.connect(addr1).yeaDraft(1);
      await contract.connect(addr2).yeaDraft(1);
      await contract.connect(addr3).yeaDraft(1);
      await contract.connect(addr4).yeaDraft(1);
      await contract.connect(addr5).yeaDraft(1);

      await expect(contract.deleteProp(1))
        .to.emit(contract, "PropositionDeleted")
        .withArgs(1, owner.address);
    });

    it("Should reset draft when proposition deleted", async function () {
      await contract.createDraft("Test draft");
      await contract.connect(addr1).yeaDraft(1);
      await contract.connect(addr2).yeaDraft(1);
      await contract.connect(addr3).yeaDraft(1);
      await contract.connect(addr4).yeaDraft(1);
      await contract.connect(addr5).yeaDraft(1);

      await contract.deleteProp(1);

      const draft = await contract.getDraft(1);
      expect(draft.promoted).to.equal(false);
      expect(draft.propId).to.equal(0);
    });
  });

  describe("View Functions", function () {
    it("Should return correct counts", async function () {
      await contract.createDraft("Draft 1");
      await contract.createDraft("Draft 2");
      
      const counts = await contract.getCounts();
      expect(counts.totalDrafts).to.equal(2);
      expect(counts.totalProps).to.equal(0);
    });

    it("Should return all draft IDs", async function () {
      await contract.createDraft("Draft 1");
      await contract.createDraft("Draft 2");
      
      const ids = await contract.getAllDraftIds();
      expect(ids.length).to.equal(2);
    });

    it("Should return all prop IDs", async function () {
      await contract.createDraft("Draft 1");
      await contract.connect(addr1).yeaDraft(1);
      await contract.connect(addr2).yeaDraft(1);
      await contract.connect(addr3).yeaDraft(1);
      await contract.connect(addr4).yeaDraft(1);
      await contract.connect(addr5).yeaDraft(1);
      
      const ids = await contract.getAllPropIds();
      expect(ids.length).to.equal(1);
    });
  });

  // Helper function
  async function getTimestamp() {
    const block = await ethers.provider.getBlock("latest");
    return block.timestamp;
  }
});
