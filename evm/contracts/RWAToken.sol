// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

import "@openzeppelin/contracts/token/ERC20/ERC20.sol";
import "@openzeppelin/contracts/access/Ownable.sol";
import "@openzeppelin/contracts/utils/Pausable.sol";

/// @title RWAToken - Real World Asset / Stock Tokenization
/// @notice ERC-20 token with mint, freeze, pause, and owner-based governance
contract RWAToken is ERC20, Ownable, Pausable {
    mapping(address => bool) private _frozenAccounts;

    event AccountFrozen(address indexed account);
    event AccountUnfrozen(address indexed account);

    constructor(
        string memory name_,
        string memory symbol_,
        uint256 initialSupply
    ) ERC20(name_, symbol_) Ownable(msg.sender) {
        if (initialSupply > 0) {
            _mint(msg.sender, initialSupply * 10 ** decimals());
        }
    }

    /// @notice Mint new tokens (owner only)
    function mint(address to, uint256 amount) external onlyOwner whenNotPaused {
        _mint(to, amount);
    }

    /// @notice Burn tokens from caller's balance
    function burn(uint256 amount) external whenNotPaused {
        require(!_frozenAccounts[msg.sender], "Account is frozen");
        _burn(msg.sender, amount);
    }

    /// @notice Freeze an account (owner only)
    function freezeAccount(address account) external onlyOwner {
        require(account != address(0), "Cannot freeze zero address");
        _frozenAccounts[account] = true;
        emit AccountFrozen(account);
    }

    /// @notice Unfreeze an account (owner only)
    function unfreezeAccount(address account) external onlyOwner {
        _frozenAccounts[account] = false;
        emit AccountUnfrozen(account);
    }

    /// @notice Check if an account is frozen
    function isFrozen(address account) external view returns (bool) {
        return _frozenAccounts[account];
    }

    /// @notice Pause all token transfers (owner only)
    function pause() external onlyOwner {
        _pause();
    }

    /// @notice Unpause all token transfers (owner only)
    function unpause() external onlyOwner {
        _unpause();
    }

    /// @dev Override _update to enforce freeze and pause checks on transfers
    function _update(
        address from,
        address to,
        uint256 value
    ) internal override whenNotPaused {
        if (from != address(0)) {
            require(!_frozenAccounts[from], "Sender account is frozen");
        }
        if (to != address(0)) {
            require(!_frozenAccounts[to], "Recipient account is frozen");
        }
        super._update(from, to, value);
    }
}
