// SPDX-License-Identifier: MIT
pragma solidity 0.8.24;

import {ERC20} from "@openzeppelin/contracts/token/ERC20/ERC20.sol";
import {ERC20Burnable} from "@openzeppelin/contracts/token/ERC20/extensions/ERC20Burnable.sol";
import {ERC20Permit} from "@openzeppelin/contracts/token/ERC20/extensions/ERC20Permit.sol";

/// @title PWE-Lithium_vetterland (PWELI)
/// @notice A fixed-supply meme token on Base. It is a collectible community
///         token only: it does not represent, and is not backed by or
///         redeemable for, any mineral resource, property, company share or
///         other asset, and it carries no right to profits or payments.
/// @dev The whole supply is minted once in the constructor. There is no owner,
///      no further minting, no fees, no pausing and no blacklist.
contract PWELithium is ERC20, ERC20Burnable, ERC20Permit {
    /// @notice Fixed total supply: 6,941,000,000 tokens (18 decimals).
    uint256 public constant TOTAL_SUPPLY = 6_941_000_000 * 10 ** 18;

    error ZeroAddress();
    error LengthMismatch();
    error AllocationTotalMismatch(uint256 expected, uint256 actual);

    /// @param recipients Addresses that receive the initial allocation.
    /// @param amounts    Amounts in base units (18 decimals); must sum to TOTAL_SUPPLY.
    constructor(address[] memory recipients, uint256[] memory amounts)
        ERC20("PWE-Lithium_vetterland", "PWELI")
        ERC20Permit("PWE-Lithium_vetterland")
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
