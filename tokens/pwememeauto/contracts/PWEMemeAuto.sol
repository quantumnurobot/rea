// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import {ERC20} from "@openzeppelin/contracts/token/ERC20/ERC20.sol";
import {ERC20Burnable} from "@openzeppelin/contracts/token/ERC20/extensions/ERC20Burnable.sol";
import {ERC20Permit} from "@openzeppelin/contracts/token/ERC20/extensions/ERC20Permit.sol";

/// @title PWEMemeAuto meme token
/// @notice A fixed-supply community meme token. It is separate from the
///         PWEMemeAuto trading bot: it pays no share of trading profits, gives
///         no claim on any fund, account or company, and promises no return.
///         It has no owner, no admin keys, no minting after deployment, no
///         fees, no blacklist and no pause.
contract PWEMemeAuto is ERC20, ERC20Burnable, ERC20Permit {
    /// @notice 1,000,000,000 tokens with 18 decimals, all minted once at deployment.
    uint256 public constant TOTAL_SUPPLY = 1_000_000_000 ether;

    error ZeroAddress();
    error LengthMismatch();
    error AllocationTotalMismatch();

    /// @param recipients wallets that receive the initial allocation
    /// @param amounts token amounts (18 decimals) for each wallet; must sum to TOTAL_SUPPLY
    constructor(address[] memory recipients, uint256[] memory amounts)
        ERC20("PWEMemeAuto", "PWEMEMEAUTO")
        ERC20Permit("PWEMemeAuto")
    {
        if (recipients.length != amounts.length) revert LengthMismatch();
        uint256 sum;
        for (uint256 i = 0; i < recipients.length; i++) {
            if (recipients[i] == address(0)) revert ZeroAddress();
            sum += amounts[i];
            _mint(recipients[i], amounts[i]);
        }
        if (sum != TOTAL_SUPPLY) revert AllocationTotalMismatch();
    }
}
