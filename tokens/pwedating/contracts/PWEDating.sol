// SPDX-License-Identifier: MIT
pragma solidity 0.8.24;

import {ERC20} from "@openzeppelin/contracts/token/ERC20/ERC20.sol";
import {ERC20Burnable} from "@openzeppelin/contracts/token/ERC20/extensions/ERC20Burnable.sol";
import {ERC20Permit} from "@openzeppelin/contracts/token/ERC20/extensions/ERC20Permit.sol";

/// @title PWEDating (PWEDATING)
/// @notice A fixed-supply community token on Base for the PWEDating dating app
///         concept. It is not an investment, carries no right to profits or
///         payments, and is not needed to use any app feature.
/// @dev The whole supply is minted once in the constructor. There is no owner,
///      no further minting, no fees, no pausing and no blacklist. The token
///      stores no personal, biometric or neural data, and none should ever be
///      written on-chain.
contract PWEDating is ERC20, ERC20Burnable, ERC20Permit {
    /// @notice Fixed total supply: 300,000,000 tokens (18 decimals).
    uint256 public constant TOTAL_SUPPLY = 300_000_000 * 10 ** 18;

    error ZeroAddress();
    error LengthMismatch();
    error AllocationTotalMismatch(uint256 expected, uint256 actual);

    /// @param recipients Addresses that receive the initial allocation.
    /// @param amounts    Amounts in base units (18 decimals); must sum to TOTAL_SUPPLY.
    constructor(address[] memory recipients, uint256[] memory amounts)
        ERC20("PWEDating", "PWEDATING")
        ERC20Permit("PWEDating")
    {
        if (recipients.length != amounts.length || recipients.length == 0) revert LengthMismatch();
        uint256 sum;
        for (uint256 i = 0; i < recipients.length; ++i) {
            if (recipients[i] == address(0)) revert ZeroAddress();
            sum += amounts[i];
            _mint(recipients[i], amounts[i]);
        }
        if (sum != TOTAL_SUPPLY) revert AllocationTotalMismatch(TOTAL_SUPPLY, sum);
    }
}
